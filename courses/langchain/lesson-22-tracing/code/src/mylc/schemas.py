# schemas.py: the SHAPE of the data we want back. The model reads every field name and description.
from typing import Literal

from pydantic import BaseModel, Field


class Answer(BaseModel):
    """A short, checkable answer about the files in the workspace."""

    answer: str = Field(description="The answer in one or two sentences.")
    files_used: list[str] = Field(
        description="Paths of the workspace files the answer is based on. An empty list if no file was used."
    )
    confidence: Literal["high", "medium", "low"] = Field(
        description="high only if the answer was read directly from a file; low if you are guessing."
    )


class ContactInfo(BaseModel):
    """Contact details found in a piece of text."""

    name: str = Field(description="The person's full name.")
    email: str | None = Field(default=None, description="Email address, or null if the text has none.")
    phone: str | None = Field(default=None, description="Phone number, or null if the text has none.")
