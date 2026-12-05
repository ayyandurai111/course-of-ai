# test_schemas.py: the schemas check data by themselves. No network, no model, no key needed.
import pytest
from pydantic import ValidationError

from mylc.schemas import Answer, ContactInfo


def test_a_good_answer_is_accepted():
    a = Answer(answer="It is in inventory.py.", files_used=["inventory.py"], confidence="high")
    assert a.files_used == ["inventory.py"]


def test_a_wrong_confidence_word_is_refused():
    with pytest.raises(ValidationError):
        Answer(answer="x", files_used=[], confidence="certain")


def test_a_missing_field_is_refused():
    with pytest.raises(ValidationError):
        Answer(answer="x", confidence="low")  # files_used is missing


def test_optional_fields_can_be_left_out():
    c = ContactInfo(name="Asha Rao")
    assert c.email is None and c.phone is None


def test_the_model_sees_field_descriptions():
    schema = Answer.model_json_schema()
    assert "description" in schema["properties"]["confidence"]
