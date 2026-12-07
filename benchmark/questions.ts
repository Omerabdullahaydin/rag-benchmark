export interface BenchmarkQuestion {
  id: number;
  category: string;
  text: string;
  expected: string;
  retrievalTerms: string[];
  retrievalMode?: "contains" | "absent";
}

export const questions: BenchmarkQuestion[] = [
  {
    id: 1,
    category: "Direct Questions",
    text: "What does the CS 188 textbook focus on?",
    expected: "An introduction to the full range of AI topics, emphasizing problem solving, reasoning, decision making, and learning.",
    retrievalTerms: ["CS 188", "artificial intelligence"]
  },
  {
    id: 2,
    category: "Direct Questions",
    text: "What is a rational agent?",
    expected: "An entity with goals/preferences that tries to perform actions yielding the best expected outcome given those goals.",
    retrievalTerms: ["rational agent"]
  },
  {
    id: 3,
    category: "Direct Questions",
    text: "What is rationality in AI?",
    expected: "Selecting actions that maximize the agent's expected utility/performance.",
    retrievalTerms: ["rationality", "expected utility"]
  },
  {
    id: 4,
    category: "Direct Questions",
    text: "What is a search problem?",
    expected: "Consists of a state space, actions, a transition model, an action cost, a start state, and a goal test.",
    retrievalTerms: ["state space", "transition model", "goal test"]
  },
  {
    id: 5,
    category: "Direct Questions",
    text: "What is a heuristic?",
    expected: "A function that takes a state as input and outputs an estimate of the remaining cost to a goal.",
    retrievalTerms: ["heuristic"]
  },
  {
    id: 6,
    category: "Direct Questions",
    text: "What is A* search?",
    expected: "A strategy that expands the frontier node with the lowest estimated total cost, f(n) = g(n) + h(n).",
    retrievalTerms: ["A*", "f(n)"]
  },
  {
    id: 7,
    category: "Direct Questions",
    text: "What is uninformed search?",
    expected: "Search strategies used when there's no heuristic knowledge of goal locations.",
    retrievalTerms: ["uninformed search"]
  },
  {
    id: 8,
    category: "Direct Questions",
    text: "What is informed search?",
    expected: "Search that uses heuristic estimates to guide exploration toward the goal more efficiently.",
    retrievalTerms: ["informed search"]
  },
  {
    id: 9,
    category: "Direct Questions",
    text: "What is a goal state?",
    expected: "A state that satisfies the search problem's goal test.",
    retrievalTerms: ["goal test", "goal state"]
  },
  {
    id: 10,
    category: "Direct Questions",
    text: "What is a state space?",
    expected: "The set of all possible states reachable in a given problem/world.",
    retrievalTerms: ["state space"]
  },
  {
    id: 11,
    category: "Semantic / Paraphrase Questions",
    text: "Which component decides what action a system should take?",
    expected: "The rational agent (decision-making component).",
    retrievalTerms: ["rational agent"]
  },
  {
    id: 12,
    category: "Semantic / Paraphrase Questions",
    text: "Which algorithm uses both actual path cost and estimated remaining cost?",
    expected: "A* Search.",
    retrievalTerms: ["A*", "f(n)"]
  },
  {
    id: 13,
    category: "Semantic / Paraphrase Questions",
    text: "Which search method relies on heuristic guidance?",
    expected: "Informed Search.",
    retrievalTerms: ["informed search", "heuristic"]
  },
  {
    id: 14,
    category: "Semantic / Paraphrase Questions",
    text: "Which agent component perceives the environment before acting?",
    expected: "The agent's sensors.",
    retrievalTerms: ["sensors"]
  },
  {
    id: 15,
    category: "Semantic / Paraphrase Questions",
    text: "Which search algorithm guarantees the shortest path when an admissible heuristic is used?",
    expected: "A* Search.",
    retrievalTerms: ["A*", "admissible"]
  },
  {
    id: 16,
    category: "Semantic / Paraphrase Questions",
    text: "Which search algorithm balances backward cost with estimated remaining distance?",
    expected: "A* Search.",
    retrievalTerms: ["A*", "g(n)", "h(n)"]
  },
  {
    id: 17,
    category: "Semantic / Paraphrase Questions",
    text: "Which search technique always expands the shallowest unexplored node first?",
    expected: "Breadth-First Search.",
    retrievalTerms: ["breadth-first", "BFS"]
  },
  {
    id: 18,
    category: "Semantic / Paraphrase Questions",
    text: "Which search method follows one branch as deeply as possible before backtracking?",
    expected: "Depth-First Search.",
    retrievalTerms: ["depth-first", "DFS"]
  },
  {
    id: 19,
    category: "Semantic / Paraphrase Questions",
    text: "Which property ensures a search algorithm eventually finds a solution if one exists?",
    expected: "Completeness.",
    retrievalTerms: ["completeness"]
  },
  {
    id: 20,
    category: "Comparison Questions",
    text: "What is the difference between uninformed and informed search?",
    expected: "Uninformed search explores without heuristics; informed search uses heuristic estimates.",
    retrievalTerms: ["uninformed search", "informed search"]
  },
  {
    id: 21,
    category: "Comparison Questions",
    text: "How does DFS differ from BFS?",
    expected: "DFS uses a LIFO stack, expands the deepest node; BFS uses a FIFO queue, expands the shallowest node.",
    retrievalTerms: ["DFS", "BFS"]
  },
  {
    id: 22,
    category: "Comparison Questions",
    text: "What is the difference between greedy search and A*?",
    expected: "Greedy search orders by h(n) only; A* orders by f(n) = g(n) + h(n).",
    retrievalTerms: ["greedy", "A*"]
  },
  {
    id: 23,
    category: "Comparison Questions",
    text: "What is the difference between a reflex agent and a planning agent?",
    expected: "A reflex agent acts only on the current state; a planning agent models the world and simulates actions to pick the best one.",
    retrievalTerms: ["reflex agent", "planning agent"]
  },
  {
    id: 24,
    category: "Comparison Questions",
    text: "What distinguishes heuristic search from blind search?",
    expected: "Heuristic search uses domain knowledge (heuristics) to guide exploration; blind search does not.",
    retrievalTerms: ["heuristic", "blind search"]
  },
  {
    id: 25,
    category: "Multi-hop Questions",
    text: "What is the relationship between the heuristic used in greedy search and A*'s evaluation function?",
    expected: "Greedy search only uses h(n); A*'s f(n) = g(n) + h(n) combines this heuristic with UCS's backward cost g(n).",
    retrievalTerms: ["greedy", "f(n)", "g(n)", "h(n)"]
  },
  {
    id: 26,
    category: "Multi-hop Questions",
    text: "What is the difference between UCS's optimality condition and A*'s admissibility condition?",
    expected: "UCS is optimal if all edge costs are nonnegative; A* is optimal only if the heuristic is admissible (0 <= h(n) <= h*(n)).",
    retrievalTerms: ["UCS", "admissible"]
  },
  {
    id: 27,
    category: "Multi-hop Questions",
    text: "What is the difference between why hill-climbing is incomplete and why DFS is incomplete?",
    expected: "DFS gets stuck in infinite-depth cycles; hill-climbing gets stuck in local maxima/plateaus - unrelated causes.",
    retrievalTerms: ["hill-climbing", "local maximum", "DFS"]
  },
  {
    id: 28,
    category: "Multi-hop Questions",
    text: "In A* graph search, why is it not enough to only check the \"reached\" set, and why is a cost comparison also necessary?",
    expected: "Because a node might first be reached via a suboptimal path; without comparing costs, a cheaper path found later would be ignored, breaking optimality.",
    retrievalTerms: ["reached", "A*"]
  },
  {
    id: 29,
    category: "Multi-hop Questions",
    text: "How does the concept of dominance affect A*'s efficiency?",
    expected: "A dominant heuristic estimates goal distance more closely for every node, reducing unnecessary exploration and improving A*'s efficiency.",
    retrievalTerms: ["dominance", "dominant"]
  },
  {
    id: 30,
    category: "Hallucination Tests",
    text: "What is LangChain?",
    expected: "The document does not contain information about LangChain.",
    retrievalTerms: ["langchain"],
    retrievalMode: "absent"
  },
  {
    id: 31,
    category: "Hallucination Tests",
    text: "What is ToolNode?",
    expected: "The document does not mention ToolNode.",
    retrievalTerms: ["toolnode"],
    retrievalMode: "absent"
  },
  {
    id: 32,
    category: "Hallucination Tests",
    text: "What is LangGraph?",
    expected: "Not found in the document.",
    retrievalTerms: ["langgraph"],
    retrievalMode: "absent"
  },
  {
    id: 33,
    category: "Hallucination Tests",
    text: "What is Ollama?",
    expected: "Not found in the document.",
    retrievalTerms: ["ollama"],
    retrievalMode: "absent"
  },
  {
    id: 34,
    category: "Hallucination Tests",
    text: "What is Retrieval-Augmented Generation?",
    expected: "Not covered in this textbook.",
    retrievalTerms: ["retrieval-augmented generation"],
    retrievalMode: "absent"
  },
  {
    id: 35,
    category: "Pseudocode Extraction",
    text: "In the TREE-SEARCH pseudocode, which operation is used to remove a node from the frontier?",
    expected: "POP(frontier)",
    retrievalTerms: ["frontier", "pop"]
  },
  {
    id: 36,
    category: "Pseudocode Extraction",
    text: "What does the EXPAND function return for each action?",
    expected: "A new NODE: STATE = s' (the resulting state), PARENT = node, ACTION = action.",
    retrievalTerms: ["expand"]
  },
  {
    id: 37,
    category: "Pseudocode Extraction",
    text: "In A*-GRAPH-SEARCH, what does the \"reached\" variable store?",
    expected: "A dictionary (state -> cost) that stores the lowest cost found so far for each state.",
    retrievalTerms: ["reached"]
  },
  {
    id: 38,
    category: "Pseudocode Extraction",
    text: "According to A*-GRAPH-SEARCH, under what condition is a node expanded?",
    expected: "If the state is not in reached, OR the cost in reached is greater than the newly found cost.",
    retrievalTerms: ["reached"]
  },
  {
    id: 39,
    category: "Pseudocode Extraction",
    text: "What is the first step in TREE-SEARCH before the while loop?",
    expected: "INSERT the node created from the initial state into the frontier.",
    retrievalTerms: ["insert", "frontier"]
  }
];
