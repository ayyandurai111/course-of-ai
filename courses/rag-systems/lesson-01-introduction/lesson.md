# Lesson 1: Introduction

Goal: Know what RAG is, why it matters and who this course is for. Then get your computer ready and tell your teacher what documents you want your app to answer questions about.

## Step 1: What RAG is, why it matters, and what you will build
Teacher note: Speak in short, warm sentences. Ask the hook question first and wait for the answer. Then tell the story in your own words. Do not mention code, keys or setup yet. After "What RAG is", ask the learner to say the four-step line back in their own words. Wait. Then go on slowly, one part at a time: why it matters (two or three real uses, then the honest part, no salaries or numbers), who the course is for (in your own words), and the six stages in one line each (do not list all 26 lessons). Do not ask more questions until Step 3.

**Has an AI ever answered you with full confidence, and the answer was wrong?**

Here is a small example. A developer asks a smart AI model: "How many days do I have to return a tent to our shop?" The model has never seen the shop's rules. It does not say "I do not know". It says "30 days" in a calm voice. The real rule is 60 days.

The model was not lying. It learned from text it read before it was made, and your shop's rules were not in that text. A model is built to give an answer, so it guesses.

### What RAG is
RAG means Retrieval-Augmented Generation. The idea is simple: do not ask the model to remember your documents. Let it read the right pages first.

    Question → Find the right pages → Give them to the model → Answer from those pages

A model takes text in and gives text out. RAG only changes the text that goes in: your question, plus the right pages from your documents. It is the same model with much better answers. The answer can also point to the page it came from, so you can check it.

### Why it matters
Companies and people have their own documents: return rules, HR policies, product manuals, study notes. A model does not know them. Training a model again every time a document changes is slow and costly. So many AI products today use RAG instead: a helper for a shop's customers, a bot that answers staff questions about company rules, a search over a pile of manuals. People who can build this are in demand.

Now the honest part. A basic RAG demo can be built in an afternoon. Many demos fall apart in real use: they find the wrong pages, make up answers, run slowly, cost too much, or show private data to the wrong person. The rare skill is making RAG correct, measured and safe. That is what this course teaches.

### Who this course is for
This course is for developers, and for anyone with a pile of documents they wish they could ask questions to.

- We build the app together, step by step. Your teacher builds each part and explains why it is there. You run it and see it work.
- You need Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.
- It is not for training or fine-tuning a model from scratch.

### What you will build
By the end you have an app that answers questions from your own documents, shows where each answer came from, and keeps working when things go wrong. It grows in six stages:

1. **Read your documents** (lessons 3 to 6)
2. **Find the right pieces and answer with proof** (lessons 7 to 10)
3. **Make it better** (lessons 11 to 14)
4. **Measure it** (lessons 15 and 16)
5. **Make it fast and cheap** (lessons 17 to 20)
6. **Handle hard cases and make it safe** (lessons 21 to 27)

Each lesson is about 10 to 15 minutes and adds one ability.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we get your computer ready now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Get your computer ready
Teacher note: Explain how the lessons work and what the learner needs. Call get_lesson_code(1), build the project layout shown in "Your project folder" in a folder called my-rag (files, folders, `.env.example`, `.gitignore`, `pyproject.toml`). Create everything yourself and explain each folder in one simple sentence. Give the learner this exact address to get the key: https://build.nvidia.com (not a search engine or any other site). Never ask the learner to paste the key in chat. Ask them to run the two commands and tell you the word they see. Wait.

### How the lessons work
Each lesson is short, about 10 to 15 minutes, and adds one ability. Your teacher builds your project in a folder called `my-rag` and explains each part. You run one command and tell your teacher what you see.

### What you need
- Python 3 on your computer. Nothing heavy runs on it. The models run on NVIDIA's servers.
- A free key from https://build.nvidia.com (sign in with a free account and choose Get API Key). It starts with `nvapi-`. Never paste it in chat. Keep it in a file named `.env` in your project (copy `.env.example` and paste the key), or set it as an environment variable named `NVIDIA_API_KEY`. The `.env` file is in `.gitignore`, so it never leaves your computer by mistake.
- The course uses two models. The language model is Mistral Large 4 (`mistralai/mistral-large-4-1t-a52b`, page: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b). It also reads pictures. The embedding model is Nemotron 3.5 Embed 1B (`nvidia/nemotron-3.5-embed-1b`, page with Python example: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python). Both names are set in `src/rag/config.py`.
- Free hosted models are for testing. At the time of writing, about 40 requests per minute was reported. Check https://build.nvidia.com, because limits can change.

Run these commands in `my-rag` (your teacher helps with the activate line for your system):

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    pip install -e .
    python scripts/check_key.py

On Windows, the activate line is `.venv\Scripts\activate`. The `pip install -e .` line makes your `rag` package importable from anywhere in the project, so every file can say `from rag import config`.

Tell your teacher the word that is printed. If you see an error, read it together.

### Your project folder
Before the first line of code, your teacher sets up the folder. It starts small and grows only when a lesson needs it:

    my-rag/
      src/rag/            code that other files import (config.py, llm.py)
      scripts/            commands you run (check_key.py)
      .env                your key, never shared
      .env.example        a copy without the secret
      .gitignore          tells git what to leave out
      pyproject.toml      lets Python find `rag` everywhere
      requirements.txt    the packages to install

Why bother now? A key typed into code ends up on the internet sooner or later. And if the project is a proper package from day one, you never fix a pile of broken imports later. New folders appear in the next lessons, each at the moment it is needed.

## Step 3: What should your app answer about?
Teacher note: Ask the one open question below, with no menu of ideas. Wait. If the answer is vague, ask one follow-up. Also ask what kind of files they have (PDF, Markdown, web pages, text). Say the goal back in one sentence, ask if it is right, then call save_goal(course, goal). After it is saved, call get_exercise(1).

Here is the one question for this lesson:

**What do you want your RAG app to answer questions about?**

Think of your own documents: notes, manuals, policies, a website, a folder of PDFs. Also tell your teacher what kind of files they are, and roughly how many.

The lessons use a fake shop, "Northwind Outfitters", as a small example. Your teacher will use your documents instead, so what you build is yours.

Your teacher will say your goal back in one sentence. Check that it is right.
