# RAG Resources

## Knowledge (opened and read for this course, 2026-12-27; papers = abstract only)
- [Anthropic: Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) Best single read. Use for: chunk context, hybrid, reranking, "skip RAG under 200k tokens".
- [Chroma: Evaluating Chunking](https://www.trychroma.com/research/evaluating-chunking) Use for: chunk size and strategy. (Read the intro and findings, not the full report.)
- [Ragas: Faithfulness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/) Use for: how the metric is computed.
- [Elasticsearch: RRF](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) Use for: the formula and k = 60.
- [OWASP LLM08:2025](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/) Use for: access control, poisoning.
- [RAG, 2020](https://arxiv.org/abs/2005.11401), [HyDE](https://arxiv.org/abs/2212.10496), [Corrective RAG](https://arxiv.org/abs/2401.15884), [Adaptive-RAG](https://arxiv.org/abs/2403.14403), [GraphRAG](https://arxiv.org/abs/2404.16130)

## Seen through search summaries only
- [Lost in the Middle](https://arxiv.org/abs/2307.03172) Use for: why more chunks can hurt.
- [LazyGraphRAG](https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/) Use for: graph indexing cost.

## Wisdom (Communities)
- [r/Rag](https://www.reddit.com/r/Rag/) Not vetted yet.

## Gaps
- No primary source yet for: judge calibration (the "about 30 labels"), golden set size (30 to 50), semantic caching. These are working rules of thumb.
