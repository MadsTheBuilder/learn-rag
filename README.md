# RAG, step by step

Learn retrieval-augmented generation (RAG) from animated diagrams, one step at a time, then build a small one yourself.

**[Open the course in your browser](https://madsthebuilder.github.io/learn-rag/)** (nothing to install)

## What's inside

- 8 short lessons, about 100 minutes: chunks, hybrid search, reranking, query rewriting, agentic RAG, GraphRAG and SQL, evaluation, production
- A lab: a whole RAG pipeline in one Python file
- Practice incidents, a growth blueprint and a cheatsheet
- A design lab: drag parts onto a board, connect them, and check your own RAG system

## Run it on your computer

```
git clone https://github.com/MadsTheBuilder/learn-rag.git
```

Or use **Code > Download ZIP** and unzip it. Then open `index.html` in a browser. There is no build step. Your progress and answers stay in your browser.

## Do the lab

You need [Python 3](https://www.python.org/downloads/) and [Ollama](https://ollama.com/download). No API keys, no Python packages.

```
ollama pull nomic-embed-text
cd learn-rag/labs
python mini_rag.py index
python mini_rag.py search "E-471"
```

Then follow the **Lab** tab. In step 3 you write `fuse()` yourself, so `check` fails until you do. That is the exercise.

The `ask` command and the reranker also need a chat model (about 4.9 GB): `ollama pull llama3.1:8b`. To use another one, set `RAG_CHAT` to its name.

## Change it

Lessons are data files in `lessons/`. After an edit, run `node check.mjs` to check every diagram and link.

## Credits

The teaching style is inspired by [System Design by Dilum Sanjaya](https://designed-to-scale.vercel.app/). Sources are in [RESOURCES.md](RESOURCES.md).

MIT license.
