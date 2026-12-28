/* Output of labs/mini_rag.py eval on the author's PC, 2026-12-27. Measured, not invented. */
const RESULTS = {
 "embed": "rag-embed",
 "k": 3,
 "summary": {
  "BM25": [
   0.58,
   0.61
  ],
  "Vector": [
   1.0,
   0.88
  ],
  "Hybrid": [
   0.75,
   0.74
  ],
  "Hybrid, no filler words": [
   0.92,
   0.94
  ],
  "Hybrid + rerank": [
   0.92,
   0.92
  ]
 },
 "rows": [
  {
   "q": "What does error E-471 mean?",
   "need": [
    "errors#2"
   ],
   "kind": "exact code",
   "top": {
    "BM25": [
     "errors#2",
     "errors#1"
    ],
    "Vector": [
     "errors#2",
     "errors#1",
     "repairs#2"
    ],
    "Hybrid": [
     "errors#2",
     "errors#1",
     "repairs#2"
    ],
    "Hybrid, no filler words": [
     "errors#2",
     "errors#1",
     "repairs#2"
    ],
    "Hybrid + rerank": [
     "errors#2",
     "errors#1",
     "repairs#2"
    ]
   }
  },
  {
   "q": "E-417",
   "need": [
    "errors#1"
   ],
   "kind": "exact code",
   "top": {
    "BM25": [
     "errors#1"
    ],
    "Vector": [
     "errors#1",
     "errors#2",
     "people#2"
    ],
    "Hybrid": [
     "errors#1",
     "errors#2",
     "people#2"
    ],
    "Hybrid, no filler words": [
     "errors#1",
     "errors#2",
     "people#2"
    ],
    "Hybrid + rerank": [
     "errors#1",
     "people#2",
     "pets#2"
    ]
   }
  },
  {
   "q": "How much is the service charge now?",
   "need": [
    "fees#1"
   ],
   "kind": "old vs new",
   "top": {
    "BM25": [
     "fees#1",
     "fees-2024#1",
     "errors#2"
    ],
    "Vector": [
     "fees-2024#1",
     "fees#1",
     "fees#2"
    ],
    "Hybrid": [
     "fees#1",
     "fees-2024#1",
     "moving#2"
    ],
    "Hybrid, no filler words": [
     "fees#1",
     "fees-2024#1",
     "fees#2"
    ],
    "Hybrid + rerank": [
     "fees#1",
     "fees-2024#1",
     "moving#2"
    ]
   }
  },
  {
   "q": "What happens if I settle my bill too late?",
   "need": [
    "fees#2"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "fees#2"
    ],
    "Vector": [
     "leave#1",
     "fees#2",
     "repairs#1"
    ],
    "Hybrid": [
     "fees#2",
     "leave#1",
     "repairs#1"
    ],
    "Hybrid, no filler words": [
     "fees#2",
     "leave#1",
     "repairs#1"
    ],
    "Hybrid + rerank": [
     "fees#2",
     "leave#1",
     "repairs#1"
    ]
   }
  },
  {
   "q": "Can I bring my puppy to live with me?",
   "need": [
    "pets#1"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "errors#1",
     "pets#2",
     "pool#1"
    ],
    "Vector": [
     "pets#1",
     "pets#2",
     "pool#2"
    ],
    "Hybrid": [
     "pets#2",
     "pool#1",
     "moving#2"
    ],
    "Hybrid, no filler words": [
     "pets#1",
     "pets#2",
     "pool#2"
    ],
    "Hybrid + rerank": [
     "pets#1",
     "pets#2",
     "pool#1"
    ]
   }
  },
  {
   "q": "My flat is boiling in August, how fast will someone come?",
   "need": [
    "repairs#1"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "moving#2",
     "errors#2",
     "pool#2"
    ],
    "Vector": [
     "repairs#1",
     "moving#1",
     "fees#2"
    ],
    "Hybrid": [
     "repairs#1",
     "moving#2",
     "moving#1"
    ],
    "Hybrid, no filler words": [
     "repairs#1",
     "moving#1",
     "fees#2"
    ],
    "Hybrid + rerank": [
     "repairs#1",
     "repairs#2",
     "moving#2"
    ]
   }
  },
  {
   "q": "I want to break my rental agreement before it finishes",
   "need": [
    "leave#1"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "errors#2",
     "moving#1",
     "errors#1"
    ],
    "Vector": [
     "leave#1",
     "moving#1",
     "errors#1"
    ],
    "Hybrid": [
     "moving#1",
     "errors#1",
     "moving#2"
    ],
    "Hybrid, no filler words": [
     "leave#1",
     "moving#1",
     "errors#1"
    ],
    "Hybrid + rerank": [
     "leave#1",
     "moving#1",
     "errors#1"
    ]
   }
  },
  {
   "q": "When can I go for a swim?",
   "need": [
    "pool#1"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "errors#1",
     "leave#1",
     "repairs#1"
    ],
    "Vector": [
     "pool#1",
     "pool#2",
     "repairs#1"
    ],
    "Hybrid": [
     "repairs#1",
     "pool#2",
     "leave#1"
    ],
    "Hybrid, no filler words": [
     "pool#1",
     "pool#2",
     "repairs#1"
    ],
    "Hybrid + rerank": [
     "repairs#1",
     "pool#2",
     "leave#1"
    ]
   }
  },
  {
   "q": "How early must I reserve the lift for my sofa?",
   "need": [
    "moving#1"
   ],
   "kind": "paraphrase",
   "top": {
    "BM25": [
     "leave#1",
     "pets#2",
     "pets#1"
    ],
    "Vector": [
     "moving#1",
     "repairs#1",
     "repairs#2"
    ],
    "Hybrid": [
     "leave#1",
     "moving#1",
     "pool#2"
    ],
    "Hybrid, no filler words": [
     "leave#1",
     "pets#2",
     "pets#1"
    ],
    "Hybrid + rerank": [
     "moving#1",
     "leave#1",
     "pool#2"
    ]
   }
  },
  {
   "q": "Which office does the boss of Lina Haddad work from?",
   "need": [
    "people#1",
    "people#2"
   ],
   "kind": "two hops",
   "top": {
    "BM25": [
     "people#1",
     "people#2",
     "pool#2"
    ],
    "Vector": [
     "people#1",
     "people#2",
     "pool#2"
    ],
    "Hybrid": [
     "people#1",
     "people#2",
     "pool#2"
    ],
    "Hybrid, no filler words": [
     "people#1",
     "people#2",
     "pool#2"
    ],
    "Hybrid + rerank": [
     "people#1",
     "people#2",
     "pool#2"
    ]
   }
  },
  {
   "q": "Who approves a refund of AED 9,000?",
   "need": [
    "people#2"
   ],
   "kind": "keyword",
   "top": {
    "BM25": [
     "people#2",
     "moving#2",
     "fees#2"
    ],
    "Vector": [
     "moving#2",
     "people#2",
     "errors#1"
    ],
    "Hybrid": [
     "people#2",
     "moving#2",
     "fees-2024#1"
    ],
    "Hybrid, no filler words": [
     "people#2",
     "moving#2",
     "fees#1"
    ],
    "Hybrid + rerank": [
     "people#2",
     "moving#2",
     "fees-2024#1"
    ]
   }
  },
  {
   "q": "What papers do I need to register a cat?",
   "need": [
    "pets#2"
   ],
   "kind": "keyword",
   "top": {
    "BM25": [
     "pets#2",
     "pool#2",
     "moving#2"
    ],
    "Vector": [
     "pets#2",
     "pets#1",
     "moving#1"
    ],
    "Hybrid": [
     "pets#2",
     "pool#2",
     "pets#1"
    ],
    "Hybrid, no filler words": [
     "pets#2",
     "pool#2",
     "pool#1"
    ],
    "Hybrid + rerank": [
     "pets#2",
     "pool#2",
     "pets#1"
    ]
   }
  }
 ]
};
