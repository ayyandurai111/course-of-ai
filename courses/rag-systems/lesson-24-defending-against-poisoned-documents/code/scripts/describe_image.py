# describe_image.py: see what the vision model says about one picture. Usage: python describe_image.py photo.png
import sys

from rag.ingestion import images

print(images.describe_image(sys.argv[1]))
