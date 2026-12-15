import os

NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "wikigraph123")

STREAM_URL = "https://stream.wikimedia.org/v2/stream/recentchange"
# Wikimedia asks automated clients to send a descriptive User-Agent.
USER_AGENT = "wikigraph-student-project/0.1 (graph data science course project)"

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
