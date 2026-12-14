"""Render every formula with real LaTeX (latex + dvipng) to transparent PNGs."""
import subprocess, os, sys
OUT = sys.argv[1]; T = os.path.join(os.path.dirname(OUT.rstrip('/')), "tex")
NAVY = "rgb 0.043 0.106 0.247"; WHITE = "rgb 1 1 1"
F = {
 "graph": r"""\begin{aligned}
 G &= (V,\,E,\,\tau,\,\phi)\\[2pt]
 V &= V_{\mathrm{editor}} \cup V_{\mathrm{page}} \cup V_{\mathrm{wiki}}\\[2pt]
 E &\subseteq \big(V_{\mathrm{editor}}\times V_{\mathrm{page}}\big)\cup\big(V_{\mathrm{page}}\times V_{\mathrm{wiki}}\big)\\[2pt]
 \tau &: V \to \{\text{Editor},\ \text{Page},\ \text{Wiki}\}\\[2pt]
 \phi &: E \to \{\texttt{EDITED},\ \texttt{IN\_WIKI}\}\\[2pt]
 w(e,p) &= \text{jumlah suntingan } e \text{ pada } p
 \end{aligned}""",
 "B": r"""B=\bordermatrix{ & p_1 & p_2 & p_3 & p_4 \cr
  e_1 & 1 & 1 & 1 & 0 \cr e_2 & 0 & 1 & 0 & 1 \cr e_3 & 0 & 0 & 0 & 1}""",
 "A": r"""A=\begin{pmatrix}\mathbf{0} & B\\[2pt] B^{\top} & \mathbf{0}\end{pmatrix}
  \qquad \deg(e)=\sum_{p} B_{ep}\,,\quad \deg(e_1)=3""",
 "proj": r"""BB^{\top}=\begin{pmatrix}3&1&0\\1&2&1\\0&1&1\end{pmatrix}""",
 "jacc": r"""J(p_2,p_4)=\frac{|N(p_2)\cap N(p_4)|}{|N(p_2)\cup N(p_4)|}
  =\frac{|\{e_1,e_2\}\cap\{e_2,e_3\}|}{|\{e_1,e_2,e_3\}|}=\frac{1}{3}""",
 "density": r"""\rho=\frac{|E_{\texttt{EDITED}}|}{|V_{\mathrm{editor}}|\,|V_{\mathrm{page}}|}
  =\frac{2{,}79\times10^{6}}{78\,530\times2{,}64\times10^{6}}\approx1{,}3\times10^{-5}""",
 "homo": r"""\bar{h}_c=\frac{1}{|V_c|}\sum_{v\in V_c}\frac{\big|\{u\in N(v):\,y_u=\text{bot}\}\big|}{|N(v)|}""",
 "mp": r"""\begin{aligned}
 h_p^{(1)} &= \sigma\Big(W_1\,x_p + \operatorname{AGG}\big\{x_o : o \to p\big\}\Big)\\[4pt]
 h_e^{(2)} &= \sigma\Big(W_2\,h_e^{(1)} + \operatorname{AGG}\big\{h_p^{(1)} : p\in N(e)\big\}\Big)\\[4pt]
 \hat{y}_e &= \operatorname{softmax}\big(W\,h_e^{(2)} + W_{\mathrm{skip}}\,x_e\big)
 \end{aligned}""",
 "mlp": r"""\hat{y}_e=\operatorname{MLP}(x_e)""",
 "sign": r"""\hat{y}_e=\operatorname{MLP}\big(x_e\,\|\,\bar{A}x\,\|\,\bar{A}^{2}x\big)""",
 "sage": r"""h_v'=\sigma\big(W\,[\,h_v\,\|\,\operatorname*{mean}_{u\in N(v)}h_u\,]\big)""",
 "gat": r"""h_v'=\sigma\Big(\sum_{u\in N(v)}\alpha_{vu}\,W h_u\Big)""",
 "loss": r"""\mathcal{L}=-\sum_{v}w_{y_v}\log\hat{y}_{v,y_v},\qquad w_{\text{bot}}=\sqrt{N_{\text{manusia}}/N_{\text{bot}}}""",
}
DOC = r"""\documentclass[12pt]{article}
\usepackage{amsmath,amssymb}
\pagestyle{empty}
\begin{document}
$\displaystyle %s$
\end{document}"""
os.makedirs(T, exist_ok=True)
for name, body in F.items():
    for suffix, fg in (("", NAVY), ("_w", WHITE)):
        tex = os.path.join(T, name + ".tex")
        open(tex, "w").write(DOC % body)
        r = subprocess.run(["latex", "-interaction=nonstopmode", "-output-directory", T, tex], capture_output=True, text=True)
        if r.returncode:
            print("LaTeX error in", name, r.stdout[-800:]); sys.exit(1)
        subprocess.run(["dvipng", "-q", "-T", "tight", "-bg", "Transparent", "-D", "600", "-fg", fg,
                        "-o", os.path.join(OUT, f"tex_{name}{suffix}.png"), os.path.join(T, name + ".dvi")], check=True)
print("rendered", len(F), "formulas")
