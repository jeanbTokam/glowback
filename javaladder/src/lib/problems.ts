/**
 * The problem bank. Each problem is a method on `class Solution`, judged by a generated
 * Java harness (see harness.ts). Test `args` and `expected` are Java expressions; the
 * `Gen` helper (harness.ts) builds large inputs for the performance tests.
 *
 * The first SAMPLE_COUNT tests of each problem are the visible examples ("Run");
 * "Submit" runs every test. `reference` and `hints` never reach the browser.
 */

export type Difficulty = "easy" | "medium" | "hard";

export type TestCase = {
  /** Java expressions passed to the method, comma separated. */
  args: string;
  /** Java expression for the expected return value. */
  expected: string;
  /** How the input is shown to the learner. */
  display: string;
};

export type Problem = {
  slug: string;
  title: string;
  difficulty: Difficulty;
  /** Light markdown: paragraphs, `code`, **bold**, "- " lists. */
  description: string;
  constraints: string[];
  method: string;
  /** The exact signature the learner must keep, shown in compile-error help. */
  signature: string;
  starter: string;
  tests: TestCase[];
  /** Extra Java support classes the problem needs (e.g. ListNode). */
  support?: "ListNode"[];
  reference: string;
  hints: string[];
  tags: string[];
};

export const SAMPLE_COUNT = 3;

export const STAGES: { difficulty: Difficulty; title: string; blurb: string }[] = [
  { difficulty: "easy", title: "Stage 1 · Easy", blurb: "Arrays, strings, hash maps and your first linked list." },
  { difficulty: "medium", title: "Stage 2 · Medium", blurb: "Sliding windows, sorting, dynamic programming and graphs." },
  { difficulty: "hard", title: "Stage 3 · Hard", blurb: "Two pointers, binary search, monotonic queues and 2D DP." },
];

const imports = "import java.util.*;\n\n";

export const PROBLEMS: Problem[] = [
  // ───────────────────────────── EASY ─────────────────────────────
  {
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "easy",
    tags: ["array", "hash map"],
    description: `Given an array of integers \`nums\` and an integer \`target\`, return the **indices** of the two numbers that add up to \`target\`.

Each input has exactly one solution, and you may not use the same element twice. Return the two indices in **ascending order**.`,
    constraints: ["2 ≤ nums.length ≤ 10⁴", "-10⁹ ≤ nums[i], target ≤ 10⁹", "Exactly one valid answer exists"],
    method: "twoSum",
    signature: "public int[] twoSum(int[] nums, int target)",
    starter: `${imports}class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your code here
        return new int[0];
    }
}
`,
    tests: [
      { args: "new int[]{2, 7, 11, 15}, 9", expected: "new int[]{0, 1}", display: "nums = [2,7,11,15], target = 9" },
      { args: "new int[]{3, 2, 4}, 6", expected: "new int[]{1, 2}", display: "nums = [3,2,4], target = 6" },
      { args: "new int[]{3, 3}, 6", expected: "new int[]{0, 1}", display: "nums = [3,3], target = 6" },
      { args: "new int[]{-1, -2, -3, -4, -5}, -8", expected: "new int[]{2, 4}", display: "nums = [-1,-2,-3,-4,-5], target = -8" },
      { args: "new int[]{0, 4, 3, 0}, 0", expected: "new int[]{0, 3}", display: "nums = [0,4,3,0], target = 0" },
      { args: "Gen.seq(10000), 19997", expected: "new int[]{9998, 9999}", display: "nums = [0, 1, …, 9999], target = 19997" },
    ],
    reference: `${imports}class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}
`,
    hints: [
      "A brute force tries every pair in O(n²). Can you remember the numbers you have already seen?",
      "For each nums[i], the partner you need is target - nums[i]. A HashMap from value to index finds it in O(1).",
    ],
  },
  {
    slug: "palindrome-number",
    title: "Palindrome Number",
    difficulty: "easy",
    tags: ["math"],
    description: `Given an integer \`x\`, return \`true\` if \`x\` reads the same forwards and backwards, and \`false\` otherwise.

Negative numbers are never palindromes because of the minus sign. Try to solve it **without converting the number to a String**.`,
    constraints: ["-2³¹ ≤ x ≤ 2³¹ - 1"],
    method: "isPalindrome",
    signature: "public boolean isPalindrome(int x)",
    starter: `${imports}class Solution {
    public boolean isPalindrome(int x) {
        // Write your code here
        return false;
    }
}
`,
    tests: [
      { args: "121", expected: "true", display: "x = 121" },
      { args: "-121", expected: "false", display: "x = -121" },
      { args: "10", expected: "false", display: "x = 10" },
      { args: "0", expected: "true", display: "x = 0" },
      { args: "12321", expected: "true", display: "x = 12321" },
      { args: "1234567899", expected: "false", display: "x = 1234567899" },
      { args: "2147447412", expected: "true", display: "x = 2147447412" },
    ],
    reference: `${imports}class Solution {
    public boolean isPalindrome(int x) {
        if (x < 0) return false;
        long reversed = 0;
        int n = x;
        while (n > 0) {
            reversed = reversed * 10 + n % 10;
            n /= 10;
        }
        return reversed == x;
    }
}
`,
    hints: [
      "x % 10 gives the last digit and x / 10 drops it. Use them to build the number in reverse.",
      "Reversing a large int can overflow. Store the reversed value in a long, or only reverse half of the digits.",
    ],
  },
  {
    slug: "fizz-buzz",
    title: "Fizz Buzz",
    difficulty: "easy",
    tags: ["string", "simulation"],
    description: `Given an integer \`n\`, return a \`List<String>\` of the numbers from 1 to \`n\` where:

- multiples of 3 and 5 become \`"FizzBuzz"\`
- multiples of 3 become \`"Fizz"\`
- multiples of 5 become \`"Buzz"\`
- every other number is written as itself, e.g. \`"7"\``,
    constraints: ["1 ≤ n ≤ 10⁴"],
    method: "fizzBuzz",
    signature: "public List<String> fizzBuzz(int n)",
    starter: `${imports}class Solution {
    public List<String> fizzBuzz(int n) {
        // Write your code here
        return new ArrayList<>();
    }
}
`,
    tests: [
      { args: "3", expected: 'List.of("1", "2", "Fizz")', display: "n = 3" },
      { args: "5", expected: 'List.of("1", "2", "Fizz", "4", "Buzz")', display: "n = 5" },
      {
        args: "15",
        expected:
          'List.of("1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz")',
        display: "n = 15",
      },
      { args: "1", expected: 'List.of("1")', display: "n = 1" },
      {
        args: "16",
        expected:
          'List.of("1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz", "16")',
        display: "n = 16",
      },
    ],
    reference: `${imports}class Solution {
    public List<String> fizzBuzz(int n) {
        List<String> out = new ArrayList<>(n);
        for (int i = 1; i <= n; i++) {
            if (i % 15 == 0) out.add("FizzBuzz");
            else if (i % 3 == 0) out.add("Fizz");
            else if (i % 5 == 0) out.add("Buzz");
            else out.add(String.valueOf(i));
        }
        return out;
    }
}
`,
    hints: [
      "Loop i from 1 to n inclusive and add one String to the list on each step.",
      "Check the FizzBuzz case (divisible by 15) before the Fizz and Buzz cases, or it will never be reached.",
    ],
  },
  {
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "easy",
    tags: ["stack", "string"],
    description: `Given a string \`s\` containing only the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\` and \`]\`, decide whether it is valid.

A string is valid when every open bracket is closed by the same type of bracket, and brackets are closed in the correct order.`,
    constraints: ["1 ≤ s.length ≤ 10⁴", "s contains only ()[]{}"],
    method: "isValid",
    signature: "public boolean isValid(String s)",
    starter: `${imports}class Solution {
    public boolean isValid(String s) {
        // Write your code here
        return false;
    }
}
`,
    tests: [
      { args: '"()"', expected: "true", display: 's = "()"' },
      { args: '"()[]{}"', expected: "true", display: 's = "()[]{}"' },
      { args: '"(]"', expected: "false", display: 's = "(]"' },
      { args: '"([)]"', expected: "false", display: 's = "([)]"' },
      { args: '"{[]}"', expected: "true", display: 's = "{[]}"' },
      { args: '"((("', expected: "false", display: 's = "((("' },
      { args: '"]"', expected: "false", display: 's = "]"' },
    ],
    reference: `${imports}class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '[') stack.push(']');
            else if (c == '{') stack.push('}');
            else if (stack.isEmpty() || stack.pop() != c) return false;
        }
        return stack.isEmpty();
    }
}
`,
    hints: [
      "The most recently opened bracket must be closed first. Which data structure gives you the last thing you added?",
      "Push the expected closing bracket for each opener. On a closer, pop and compare. At the end, the stack must be empty.",
    ],
  },
  {
    slug: "reverse-linked-list",
    title: "Reverse Linked List",
    difficulty: "easy",
    tags: ["linked list"],
    support: ["ListNode"],
    description: `Given the \`head\` of a singly linked list, reverse the list and return the new head.

The \`ListNode\` class is provided for you:

\`\`\`
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
}
\`\`\`

An empty list is \`null\`.`,
    constraints: ["0 ≤ number of nodes ≤ 5000", "-5000 ≤ Node.val ≤ 5000"],
    method: "reverseList",
    signature: "public ListNode reverseList(ListNode head)",
    starter: `${imports}// ListNode is provided: int val; ListNode next;
class Solution {
    public ListNode reverseList(ListNode head) {
        // Write your code here
        return head;
    }
}
`,
    tests: [
      { args: "ListNode.of(1, 2, 3, 4, 5)", expected: "ListNode.of(5, 4, 3, 2, 1)", display: "head = [1,2,3,4,5]" },
      { args: "ListNode.of(1, 2)", expected: "ListNode.of(2, 1)", display: "head = [1,2]" },
      { args: "ListNode.of()", expected: "ListNode.of()", display: "head = []" },
      { args: "ListNode.of(7)", expected: "ListNode.of(7)", display: "head = [7]" },
      { args: "ListNode.of(3, -1, 3, 0)", expected: "ListNode.of(0, 3, -1, 3)", display: "head = [3,-1,3,0]" },
    ],
    reference: `${imports}class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        while (head != null) {
            ListNode next = head.next;
            head.next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }
}
`,
    hints: [
      "Walk the list once, turning each node's next pointer around to point at the node before it.",
      "Keep three references: prev (starts null), the current node, and next (saved before you overwrite current.next).",
    ],
  },

  // ───────────────────────────── MEDIUM ─────────────────────────────
  {
    slug: "longest-substring-without-repeating",
    title: "Longest Substring Without Repeating Characters",
    difficulty: "medium",
    tags: ["sliding window", "hash map"],
    description: `Given a string \`s\`, return the length of the longest substring that contains no repeated characters.

A substring is a contiguous run of characters: in \`"pwwkew"\` the answer is \`"wke"\` (length 3), while \`"pwke"\` is not a substring.`,
    constraints: ["0 ≤ s.length ≤ 5·10⁴", "s holds English letters, digits, symbols and spaces"],
    method: "lengthOfLongestSubstring",
    signature: "public int lengthOfLongestSubstring(String s)",
    starter: `${imports}class Solution {
    public int lengthOfLongestSubstring(String s) {
        // Write your code here
        return 0;
    }
}
`,
    tests: [
      { args: '"abcabcbb"', expected: "3", display: 's = "abcabcbb"' },
      { args: '"bbbbb"', expected: "1", display: 's = "bbbbb"' },
      { args: '"pwwkew"', expected: "3", display: 's = "pwwkew"' },
      { args: '""', expected: "0", display: 's = ""' },
      { args: '" "', expected: "1", display: 's = " "' },
      { args: '"dvdf"', expected: "3", display: 's = "dvdf"' },
      { args: '"abba"', expected: "2", display: 's = "abba"' },
      { args: "Gen.letters(50000)", expected: "26", display: 's = "abc…xyzabc…" (50,000 chars)' },
    ],
    reference: `${imports}class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> last = new HashMap<>();
        int best = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            Integer seen = last.get(c);
            if (seen != null && seen >= left) left = seen + 1;
            last.put(c, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
`,
    hints: [
      "Keep a window [left, right] with no repeats and grow it one character at a time.",
      "Remember the last index of each character. When you see a repeat inside the window, jump left past its previous index.",
    ],
  },
  {
    slug: "product-of-array-except-self",
    title: "Product of Array Except Self",
    difficulty: "medium",
    tags: ["array", "prefix sums"],
    description: `Given an integer array \`nums\`, return an array \`answer\` where \`answer[i]\` is the product of every element of \`nums\` except \`nums[i]\`.

Solve it in **O(n)** time **without using division**.`,
    constraints: ["2 ≤ nums.length ≤ 10⁵", "-30 ≤ nums[i] ≤ 30", "Every product fits in a 32-bit int"],
    method: "productExceptSelf",
    signature: "public int[] productExceptSelf(int[] nums)",
    starter: `${imports}class Solution {
    public int[] productExceptSelf(int[] nums) {
        // Write your code here
        return new int[nums.length];
    }
}
`,
    tests: [
      { args: "new int[]{1, 2, 3, 4}", expected: "new int[]{24, 12, 8, 6}", display: "nums = [1,2,3,4]" },
      { args: "new int[]{-1, 1, 0, -3, 3}", expected: "new int[]{0, 0, 9, 0, 0}", display: "nums = [-1,1,0,-3,3]" },
      { args: "new int[]{2, 3}", expected: "new int[]{3, 2}", display: "nums = [2,3]" },
      { args: "new int[]{0, 0}", expected: "new int[]{0, 0}", display: "nums = [0,0]" },
      { args: "new int[]{5, 1, 1, 1}", expected: "new int[]{1, 5, 5, 5}", display: "nums = [5,1,1,1]" },
      { args: "Gen.fill(100000, 1)", expected: "Gen.fill(100000, 1)", display: "nums = [1, 1, …, 1] (100,000 ones)" },
    ],
    reference: `${imports}class Solution {
    public int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] answer = new int[n];
        answer[0] = 1;
        for (int i = 1; i < n; i++) answer[i] = answer[i - 1] * nums[i - 1];
        int suffix = 1;
        for (int i = n - 1; i >= 0; i--) {
            answer[i] *= suffix;
            suffix *= nums[i];
        }
        return answer;
    }
}
`,
    hints: [
      "answer[i] = (product of everything to the left of i) × (product of everything to the right of i).",
      "Fill the output with prefix products in one pass, then sweep from the right multiplying by a running suffix product.",
    ],
  },
  {
    slug: "merge-intervals",
    title: "Merge Intervals",
    difficulty: "medium",
    tags: ["sorting", "array"],
    description: `Given an array of \`intervals\` where \`intervals[i] = [start, end]\`, merge all overlapping intervals and return the non-overlapping intervals that cover the same ranges, **sorted by start**.

Intervals that touch, like \`[1,4]\` and \`[4,5]\`, count as overlapping.`,
    constraints: ["1 ≤ intervals.length ≤ 10⁴", "0 ≤ start ≤ end ≤ 10⁴"],
    method: "merge",
    signature: "public int[][] merge(int[][] intervals)",
    starter: `${imports}class Solution {
    public int[][] merge(int[][] intervals) {
        // Write your code here
        return intervals;
    }
}
`,
    tests: [
      {
        args: "new int[][]{{1, 3}, {2, 6}, {8, 10}, {15, 18}}",
        expected: "new int[][]{{1, 6}, {8, 10}, {15, 18}}",
        display: "intervals = [[1,3],[2,6],[8,10],[15,18]]",
      },
      { args: "new int[][]{{1, 4}, {4, 5}}", expected: "new int[][]{{1, 5}}", display: "intervals = [[1,4],[4,5]]" },
      { args: "new int[][]{{1, 4}, {0, 4}}", expected: "new int[][]{{0, 4}}", display: "intervals = [[1,4],[0,4]]" },
      { args: "new int[][]{{1, 4}, {2, 3}}", expected: "new int[][]{{1, 4}}", display: "intervals = [[1,4],[2,3]]" },
      { args: "new int[][]{{5, 6}}", expected: "new int[][]{{5, 6}}", display: "intervals = [[5,6]]" },
      {
        args: "new int[][]{{2, 3}, {4, 5}, {6, 7}, {8, 9}, {1, 10}}",
        expected: "new int[][]{{1, 10}}",
        display: "intervals = [[2,3],[4,5],[6,7],[8,9],[1,10]]",
      },
      {
        args: "new int[][]{{1, 2}, {3, 4}, {0, 0}}",
        expected: "new int[][]{{0, 0}, {1, 2}, {3, 4}}",
        display: "intervals = [[1,2],[3,4],[0,0]]",
      },
    ],
    reference: `${imports}class Solution {
    public int[][] merge(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> merged = new ArrayList<>();
        for (int[] cur : intervals) {
            if (merged.isEmpty() || merged.get(merged.size() - 1)[1] < cur[0]) {
                merged.add(new int[]{cur[0], cur[1]});
            } else {
                int[] last = merged.get(merged.size() - 1);
                last[1] = Math.max(last[1], cur[1]);
            }
        }
        return merged.toArray(new int[0][]);
    }
}
`,
    hints: [
      "Overlaps are easy to spot once the intervals are sorted by their start.",
      "After sorting, compare each interval with the last merged one: extend its end if they overlap, otherwise start a new one.",
    ],
  },
  {
    slug: "coin-change",
    title: "Coin Change",
    difficulty: "medium",
    tags: ["dynamic programming"],
    description: `You are given coin denominations \`coins\` and a total \`amount\`. Return the **fewest** coins needed to make up exactly \`amount\`, or \`-1\` if it cannot be made.

You have an unlimited number of each coin.`,
    constraints: ["1 ≤ coins.length ≤ 12", "1 ≤ coins[i] ≤ 2³¹ - 1", "0 ≤ amount ≤ 10⁴"],
    method: "coinChange",
    signature: "public int coinChange(int[] coins, int amount)",
    starter: `${imports}class Solution {
    public int coinChange(int[] coins, int amount) {
        // Write your code here
        return -1;
    }
}
`,
    tests: [
      { args: "new int[]{1, 2, 5}, 11", expected: "3", display: "coins = [1,2,5], amount = 11" },
      { args: "new int[]{2}, 3", expected: "-1", display: "coins = [2], amount = 3" },
      { args: "new int[]{1}, 0", expected: "0", display: "coins = [1], amount = 0" },
      { args: "new int[]{186, 419, 83, 408}, 6249", expected: "20", display: "coins = [186,419,83,408], amount = 6249" },
      { args: "new int[]{2, 5, 10, 1}, 27", expected: "4", display: "coins = [2,5,10,1], amount = 27" },
      { args: "new int[]{1, 2, 5}, 10000", expected: "2000", display: "coins = [1,2,5], amount = 10000" },
      { args: "new int[]{2147483647}, 2", expected: "-1", display: "coins = [2147483647], amount = 2" },
    ],
    reference: `${imports}class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
}
`,
    hints: [
      "Greedy (always take the largest coin) fails for coins like [186,419,83,408]. Think about smaller amounts first.",
      "Let dp[a] be the fewest coins for amount a. Then dp[a] = 1 + min(dp[a - c]) over every coin c ≤ a, with dp[0] = 0.",
    ],
  },
  {
    slug: "number-of-islands",
    title: "Number of Islands",
    difficulty: "medium",
    tags: ["graph", "DFS", "BFS"],
    description: `Given an \`m × n\` grid of \`'1'\` (land) and \`'0'\` (water), return the number of islands.

An island is a group of land cells connected **horizontally or vertically**. Everything outside the grid is water.`,
    constraints: ["1 ≤ m, n ≤ 300", "grid[i][j] is '0' or '1'"],
    method: "numIslands",
    signature: "public int numIslands(char[][] grid)",
    starter: `${imports}class Solution {
    public int numIslands(char[][] grid) {
        // Write your code here
        return 0;
    }
}
`,
    tests: [
      {
        args: 'Gen.grid("11110", "11010", "11000", "00000")',
        expected: "1",
        display: 'grid = ["11110","11010","11000","00000"]',
      },
      {
        args: 'Gen.grid("11000", "11000", "00100", "00011")',
        expected: "3",
        display: 'grid = ["11000","11000","00100","00011"]',
      },
      { args: 'Gen.grid("1")', expected: "1", display: 'grid = ["1"]' },
      { args: 'Gen.grid("0")', expected: "0", display: 'grid = ["0"]' },
      { args: 'Gen.grid("101", "010", "101")', expected: "5", display: 'grid = ["101","010","101"]' },
      { args: 'Gen.grid("111", "101", "111")', expected: "1", display: 'grid = ["111","101","111"]' },
      { args: "Gen.landGrid(300, 300)", expected: "1", display: "grid = 300 × 300, all land" },
    ],
    reference: `${imports}class Solution {
    public int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == '1') {
                    count++;
                    sink(grid, r, c);
                }
            }
        }
        return count;
    }

    private void sink(char[][] grid, int r0, int c0) {
        Deque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[]{r0, c0});
        grid[r0][c0] = '0';
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!stack.isEmpty()) {
            int[] cell = stack.pop();
            for (int[] d : dirs) {
                int r = cell[0] + d[0], c = cell[1] + d[1];
                if (r >= 0 && c >= 0 && r < grid.length && c < grid[0].length && grid[r][c] == '1') {
                    grid[r][c] = '0';
                    stack.push(new int[]{r, c});
                }
            }
        }
    }
}
`,
    hints: [
      "Scan every cell. Each time you find land you haven't visited, you've found a new island.",
      "When you find an island, flood-fill it (DFS or BFS) and mark its cells as visited, e.g. by setting them to '0'.",
    ],
  },

  // ───────────────────────────── HARD ─────────────────────────────
  {
    slug: "trapping-rain-water",
    title: "Trapping Rain Water",
    difficulty: "hard",
    tags: ["two pointers", "array"],
    description: `Given \`n\` non-negative integers \`height\` describing an elevation map where each bar has width 1, return how many units of rain water the map traps.

Water above bar \`i\` rises to the lower of the tallest bar on its left and the tallest bar on its right.`,
    constraints: ["1 ≤ n ≤ 2·10⁵", "0 ≤ height[i] ≤ 10⁵", "Expected: O(n) time"],
    method: "trap",
    signature: "public int trap(int[] height)",
    starter: `${imports}class Solution {
    public int trap(int[] height) {
        // Write your code here
        return 0;
    }
}
`,
    tests: [
      { args: "new int[]{0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}", expected: "6", display: "height = [0,1,0,2,1,0,1,3,2,1,2,1]" },
      { args: "new int[]{4, 2, 0, 3, 2, 5}", expected: "9", display: "height = [4,2,0,3,2,5]" },
      { args: "new int[]{1}", expected: "0", display: "height = [1]" },
      { args: "new int[]{5, 4, 1, 2}", expected: "1", display: "height = [5,4,1,2]" },
      { args: "new int[]{2, 0, 2}", expected: "2", display: "height = [2,0,2]" },
      { args: "new int[]{0, 0, 0}", expected: "0", display: "height = [0,0,0]" },
      { args: "Gen.walls(200000, 1000)", expected: "199998000", display: "height = [1000, 0, 0, …, 0, 1000] (200,000 bars)" },
    ],
    reference: `${imports}class Solution {
    public int trap(int[] height) {
        int left = 0, right = height.length - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (left < right) {
            if (height[left] < height[right]) {
                leftMax = Math.max(leftMax, height[left]);
                water += leftMax - height[left];
                left++;
            } else {
                rightMax = Math.max(rightMax, height[right]);
                water += rightMax - height[right];
                right--;
            }
        }
        return water;
    }
}
`,
    hints: [
      "Water at i = min(maxLeft(i), maxRight(i)) - height[i]. Computing both maxes for every i naively is O(n²).",
      "Use two pointers from both ends. Move the side with the lower wall: its max is the limiting factor, so you can settle that cell now.",
    ],
  },
  {
    slug: "median-of-two-sorted-arrays",
    title: "Median of Two Sorted Arrays",
    difficulty: "hard",
    tags: ["binary search", "divide and conquer"],
    description: `Given two sorted arrays \`nums1\` and \`nums2\`, return the median of the two arrays combined, as a \`double\`.

The target is **O(log(m + n))** time. Answers within 10⁻⁵ of the expected value are accepted.`,
    constraints: ["0 ≤ m, n ≤ 10⁵", "1 ≤ m + n", "-10⁶ ≤ nums1[i], nums2[i] ≤ 10⁶"],
    method: "findMedianSortedArrays",
    signature: "public double findMedianSortedArrays(int[] nums1, int[] nums2)",
    starter: `${imports}class Solution {
    public double findMedianSortedArrays(int[] nums1, int[] nums2) {
        // Write your code here
        return 0.0;
    }
}
`,
    tests: [
      { args: "new int[]{1, 3}, new int[]{2}", expected: "2.0", display: "nums1 = [1,3], nums2 = [2]" },
      { args: "new int[]{1, 2}, new int[]{3, 4}", expected: "2.5", display: "nums1 = [1,2], nums2 = [3,4]" },
      { args: "new int[]{}, new int[]{1}", expected: "1.0", display: "nums1 = [], nums2 = [1]" },
      { args: "new int[]{0, 0}, new int[]{0, 0}", expected: "0.0", display: "nums1 = [0,0], nums2 = [0,0]" },
      { args: "new int[]{2}, new int[]{}", expected: "2.0", display: "nums1 = [2], nums2 = []" },
      { args: "new int[]{1, 2, 6, 7}, new int[]{3, 4, 5}", expected: "4.0", display: "nums1 = [1,2,6,7], nums2 = [3,4,5]" },
      {
        args: "Gen.seq(100000), Gen.seqFrom(100000, 100000)",
        expected: "99999.5",
        display: "nums1 = [0 … 99999], nums2 = [100000 … 199999]",
      },
    ],
    reference: `${imports}class Solution {
    public double findMedianSortedArrays(int[] nums1, int[] nums2) {
        if (nums1.length > nums2.length) return findMedianSortedArrays(nums2, nums1);
        int m = nums1.length, n = nums2.length, half = (m + n + 1) / 2;
        int lo = 0, hi = m;
        while (lo <= hi) {
            int i = (lo + hi) / 2, j = half - i;
            int aLeft = i == 0 ? Integer.MIN_VALUE : nums1[i - 1];
            int aRight = i == m ? Integer.MAX_VALUE : nums1[i];
            int bLeft = j == 0 ? Integer.MIN_VALUE : nums2[j - 1];
            int bRight = j == n ? Integer.MAX_VALUE : nums2[j];
            if (aLeft <= bRight && bLeft <= aRight) {
                int leftMax = Math.max(aLeft, bLeft);
                if ((m + n) % 2 == 1) return leftMax;
                return (leftMax + (double) Math.min(aRight, bRight)) / 2.0;
            } else if (aLeft > bRight) {
                hi = i - 1;
            } else {
                lo = i + 1;
            }
        }
        return 0.0;
    }
}
`,
    hints: [
      "Merging both arrays is O(m + n). To reach O(log), binary search on how many elements the left half takes from the shorter array.",
      "Pick i from nums1 and j = half - i from nums2. The split is right when nums1[i-1] ≤ nums2[j] and nums2[j-1] ≤ nums1[i].",
    ],
  },
  {
    slug: "edit-distance",
    title: "Edit Distance",
    difficulty: "hard",
    tags: ["dynamic programming", "string"],
    description: `Given two strings \`word1\` and \`word2\`, return the minimum number of operations to turn \`word1\` into \`word2\`.

The allowed operations are: **insert** a character, **delete** a character, and **replace** a character.`,
    constraints: ["0 ≤ word1.length, word2.length ≤ 2000", "Lowercase English letters"],
    method: "minDistance",
    signature: "public int minDistance(String word1, String word2)",
    starter: `${imports}class Solution {
    public int minDistance(String word1, String word2) {
        // Write your code here
        return 0;
    }
}
`,
    tests: [
      { args: '"horse", "ros"', expected: "3", display: 'word1 = "horse", word2 = "ros"' },
      { args: '"intention", "execution"', expected: "5", display: 'word1 = "intention", word2 = "execution"' },
      { args: '"", ""', expected: "0", display: 'word1 = "", word2 = ""' },
      { args: '"a", ""', expected: "1", display: 'word1 = "a", word2 = ""' },
      { args: '"abc", "abc"', expected: "0", display: 'word1 = "abc", word2 = "abc"' },
      { args: '"kitten", "sitting"', expected: "3", display: 'word1 = "kitten", word2 = "sitting"' },
      {
        args: 'Gen.repeat("a", 2000), Gen.repeat("b", 2000)',
        expected: "2000",
        display: 'word1 = "aaa…" (2000), word2 = "bbb…" (2000)',
      },
    ],
    reference: `${imports}class Solution {
    public int minDistance(String word1, String word2) {
        int m = word1.length(), n = word2.length();
        int[] prev = new int[n + 1], cur = new int[n + 1];
        for (int j = 0; j <= n; j++) prev[j] = j;
        for (int i = 1; i <= m; i++) {
            cur[0] = i;
            for (int j = 1; j <= n; j++) {
                if (word1.charAt(i - 1) == word2.charAt(j - 1)) cur[j] = prev[j - 1];
                else cur[j] = 1 + Math.min(prev[j - 1], Math.min(prev[j], cur[j - 1]));
            }
            int[] t = prev; prev = cur; cur = t;
        }
        return prev[n];
    }
}
`,
    hints: [
      "Let dp[i][j] be the distance between the first i letters of word1 and the first j letters of word2.",
      "If the letters match, dp[i][j] = dp[i-1][j-1]. Otherwise it is 1 + the min of replace dp[i-1][j-1], delete dp[i-1][j], insert dp[i][j-1].",
    ],
  },
  {
    slug: "longest-valid-parentheses",
    title: "Longest Valid Parentheses",
    difficulty: "hard",
    tags: ["stack", "dynamic programming"],
    description: `Given a string \`s\` of \`(\` and \`)\` characters, return the length of the longest **well-formed** (valid) parentheses substring.`,
    constraints: ["0 ≤ s.length ≤ 10⁵", "s[i] is '(' or ')'"],
    method: "longestValidParentheses",
    signature: "public int longestValidParentheses(String s)",
    starter: `${imports}class Solution {
    public int longestValidParentheses(String s) {
        // Write your code here
        return 0;
    }
}
`,
    tests: [
      { args: '"(()"', expected: "2", display: 's = "(()"' },
      { args: '")()())"', expected: "4", display: 's = ")()())"' },
      { args: '""', expected: "0", display: 's = ""' },
      { args: '"()(())"', expected: "6", display: 's = "()(())"' },
      { args: '"())((())"', expected: "4", display: 's = "())((())"' },
      { args: '"(()(((()"', expected: "2", display: 's = "(()(((()"' },
      { args: 'Gen.repeat("()", 50000)', expected: "100000", display: 's = "()()()…" (100,000 chars)' },
    ],
    reference: `${imports}class Solution {
    public int longestValidParentheses(String s) {
        Deque<Integer> stack = new ArrayDeque<>();
        stack.push(-1);
        int best = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '(') {
                stack.push(i);
            } else {
                stack.pop();
                if (stack.isEmpty()) stack.push(i);
                else best = Math.max(best, i - stack.peek());
            }
        }
        return best;
    }
}
`,
    hints: [
      "Checking every substring is O(n³). Track where the current valid run starts instead.",
      "Push indices on a stack, starting with -1 as a base. On ')', pop; if the stack empties push i as the new base, else the run length is i - stack.peek().",
    ],
  },
  {
    slug: "sliding-window-maximum",
    title: "Sliding Window Maximum",
    difficulty: "hard",
    tags: ["monotonic queue", "sliding window"],
    description: `You are given an integer array \`nums\` and a window size \`k\`. The window slides from the far left to the far right, one position at a time.

Return an array with the **maximum** of each window, in order.`,
    constraints: ["1 ≤ nums.length ≤ 2·10⁵", "1 ≤ k ≤ nums.length", "Expected: O(n) time"],
    method: "maxSlidingWindow",
    signature: "public int[] maxSlidingWindow(int[] nums, int k)",
    starter: `${imports}class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        // Write your code here
        return new int[0];
    }
}
`,
    tests: [
      {
        args: "new int[]{1, 3, -1, -3, 5, 3, 6, 7}, 3",
        expected: "new int[]{3, 3, 5, 5, 6, 7}",
        display: "nums = [1,3,-1,-3,5,3,6,7], k = 3",
      },
      { args: "new int[]{1}, 1", expected: "new int[]{1}", display: "nums = [1], k = 1" },
      { args: "new int[]{9, 8, 7, 6}, 2", expected: "new int[]{9, 8, 7}", display: "nums = [9,8,7,6], k = 2" },
      { args: "new int[]{1, -1}, 1", expected: "new int[]{1, -1}", display: "nums = [1,-1], k = 1" },
      { args: "new int[]{4, 2, 12, 3}, 4", expected: "new int[]{12}", display: "nums = [4,2,12,3], k = 4" },
      {
        args: "Gen.seq(200000), 100000",
        expected: "Gen.seqFrom(99999, 100001)",
        display: "nums = [0 … 199999], k = 100000",
      },
    ],
    reference: `${imports}class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int[] out = new int[nums.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < nums.length; i++) {
            if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
            dq.offerLast(i);
            if (i >= k - 1) out[i - k + 1] = nums[dq.peekFirst()];
        }
        return out;
    }
}
`,
    hints: [
      "Rescanning each window is O(n·k), which is too slow when k is large.",
      "Keep a deque of indices whose values are decreasing. Drop indices that leave the window from the front and smaller values from the back; the front is the max.",
    ],
  },
];

export function getProblem(slug: string): Problem | undefined {
  return PROBLEMS.find((p) => p.slug === slug);
}

export function problemsIn(difficulty: Difficulty): Problem[] {
  return PROBLEMS.filter((p) => p.difficulty === difficulty);
}

/** What the browser is allowed to see about a problem. */
export function publicProblem(p: Problem) {
  return {
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    description: p.description,
    constraints: p.constraints,
    signature: p.signature,
    starter: p.starter,
    tags: p.tags,
    examples: p.tests.slice(0, SAMPLE_COUNT).map((t) => ({ input: t.display })),
  };
}
export type PublicProblem = ReturnType<typeof publicProblem>;
