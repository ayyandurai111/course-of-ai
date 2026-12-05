"""extract.py: structured output straight from a MODEL (no agent, no tools).
Try: python scripts/extract.py     or give your own text: python scripts/extract.py "Write to Asha Rao, asha@example.com" """
import sys

from mylc.models import get_model
from mylc.schemas import ContactInfo

text = " ".join(sys.argv[1:]) or (
    "Hi team, the new contact for the print shop is Meena Iyer. "
    "You can write to meena@printshop.example or call her on +91 98765 43210."
)

# with_structured_output returns a model that gives back a ContactInfo object, not text.
model = get_model(temperature=0).with_structured_output(ContactInfo)
result = model.invoke(f"Extract the contact details from this text:\n\n{text}")

print("type:", type(result).__name__)
print(result.model_dump_json(indent=2))
print("\nA normal Python object: name =", result.name)
