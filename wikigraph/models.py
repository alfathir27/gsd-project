import torch
import torch.nn.functional as F
from torch import nn
from torch_geometric.nn import GATConv, SAGEConv, to_hetero
from torch_geometric.utils import scatter

METADATA = (["editor", "page"], [("editor", "edited", "page"), ("page", "rev_edited", "editor")])


class MLP(nn.Module):
    """Baseline: editor features only, ignores the graph."""

    def __init__(self, hidden=64, dropout=0.3):
        super().__init__()
        self.net = nn.Sequential(nn.LazyLinear(hidden), nn.ReLU(), nn.Dropout(dropout),
                                 nn.Linear(hidden, hidden), nn.ReLU(), nn.Dropout(dropout),
                                 nn.Linear(hidden, 2))

    def forward(self, x_dict, edge_index_dict):
        return self.net(x_dict["editor"])


class _SAGE(nn.Module):
    def __init__(self, hidden, dropout):
        super().__init__()
        self.conv1 = SAGEConv((-1, -1), hidden)
        self.conv2 = SAGEConv((-1, -1), hidden)
        self.lin = nn.LazyLinear(2)
        self.drop1, self.drop2 = nn.Dropout(dropout), nn.Dropout(dropout)

    def forward(self, x, edge_index):
        x = self.drop1(F.relu(self.conv1(x, edge_index)))
        x = self.drop2(F.relu(self.conv2(x, edge_index)))
        return self.lin(x)


class _GAT(nn.Module):
    def __init__(self, hidden, dropout, heads=2):
        super().__init__()
        self.conv1 = GATConv((-1, -1), hidden // heads, heads=heads, add_self_loops=False)
        self.conv2 = GATConv((-1, -1), hidden // heads, heads=heads, add_self_loops=False)
        self.lin = nn.LazyLinear(2)
        self.drop1, self.drop2 = nn.Dropout(dropout), nn.Dropout(dropout)

    def forward(self, x, edge_index):
        x = self.drop1(F.elu(self.conv1(x, edge_index)))
        x = self.drop2(F.elu(self.conv2(x, edge_index)))
        return self.lin(x)


class HeteroGNN(nn.Module):
    """Wraps a homogeneous GNN with to_hetero and adds a skip connection from the editor's own
    features, so the model can fall back on them when the neighbourhood is uninformative."""

    def __init__(self, kind="sage", hidden=64, dropout=0.3):
        super().__init__()
        base = _SAGE(hidden, dropout) if kind == "sage" else _GAT(hidden, dropout)
        self.gnn = to_hetero(base, METADATA, aggr="sum")
        self.skip = nn.LazyLinear(2)

    def forward(self, x_dict, edge_index_dict):
        return self.gnn(x_dict, edge_index_dict)["editor"] + self.skip(x_dict["editor"])


class SIGN(nn.Module):
    """Scalable Inception Graph Network (Rossi et al., 2020) adapted to the editor-page graph:
    fixed (parameter-free) mean/max propagation of neighbour features, then an MLP.
      hop 1: mean of the editor's pages' features
      hop 2: mean and max of the co-editors' features, through those pages
    """

    def __init__(self, hidden=64, dropout=0.3):
        super().__init__()
        self.mlp = MLP(hidden, dropout)

    def forward(self, x_dict, edge_index_dict):
        xe, xp = x_dict["editor"], x_dict["page"]
        e_src, p_dst = edge_index_dict[("editor", "edited", "page")]
        p_src, e_dst = edge_index_dict[("page", "rev_edited", "editor")]
        n_e, n_p = xe.size(0), xp.size(0)
        co_mean = scatter(xe[e_src], p_dst, 0, dim_size=n_p, reduce="mean")   # page <- its editors
        co_max = scatter(xe[e_src], p_dst, 0, dim_size=n_p, reduce="max")
        hop1 = scatter(xp[p_src], e_dst, 0, dim_size=n_e, reduce="mean")       # editor <- its pages
        hop2_mean = scatter(co_mean[p_src], e_dst, 0, dim_size=n_e, reduce="mean")
        hop2_max = scatter(co_max[p_src], e_dst, 0, dim_size=n_e, reduce="mean")
        return self.mlp({"editor": torch.cat([xe, hop1, hop2_mean, hop2_max], -1)}, None)


def make_model(kind, hidden=64, dropout=0.3):
    if kind == "mlp":
        return MLP(hidden, dropout)
    if kind == "sign":
        return SIGN(hidden, dropout)
    if kind == "gat":
        # attention is stored per edge and head; hidden 32 keeps it inside an 8 GB laptop GPU
        return HeteroGNN(kind, 32, dropout)
    return HeteroGNN(kind, hidden, dropout)
