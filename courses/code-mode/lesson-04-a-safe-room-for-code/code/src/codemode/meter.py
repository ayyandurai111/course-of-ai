# meter.py: count what a run really cost. The numbers come from the model service, not from guessing.
import time
from dataclasses import dataclass, field


@dataclass
class Meter:
    rounds: int = 0            # how many times we called the model
    tool_calls: int = 0        # how many times a tool ran
    prompt_tokens: int = 0     # tokens we SENT to the model, added up over all rounds
    completion_tokens: int = 0 # tokens the model WROTE
    started: float = field(default_factory=time.time)

    def add_usage(self, reply):
        self.rounds += 1
        usage = getattr(reply, "usage", None)
        if usage:
            self.prompt_tokens += usage.prompt_tokens or 0
            self.completion_tokens += usage.completion_tokens or 0

    @property
    def seconds(self):
        return time.time() - self.started

    def report(self):
        return (
            f"model rounds: {self.rounds} | tool calls: {self.tool_calls} | "
            f"tokens sent: {self.prompt_tokens} | tokens written: {self.completion_tokens} | "
            f"time: {self.seconds:.1f}s"
        )
