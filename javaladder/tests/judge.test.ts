import { describe, expect, it } from "vitest";
import { PROBLEMS, SAMPLE_COUNT, getProblem } from "@/lib/problems";
import { judge } from "@/lib/judge";
import { localRunner } from "@/lib/runner/local";

// These run real javac/java, so they need a JDK on PATH.
describe("problem bank", () => {
  it("has 5 problems per stage, each with samples and hidden tests", () => {
    for (const d of ["easy", "medium", "hard"]) {
      expect(PROBLEMS.filter((p) => p.difficulty === d)).toHaveLength(5);
    }
    for (const p of PROBLEMS) {
      expect(p.tests.length).toBeGreaterThan(SAMPLE_COUNT);
      expect(p.hints.length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(PROBLEMS.length);
  });

  for (const problem of PROBLEMS) {
    it(`accepts the reference solution for ${problem.slug}`, async () => {
      const result = await judge(problem, problem.reference, "submit", localRunner);
      const failures = result.tests.filter((t) => !t.pass);
      expect(failures, JSON.stringify({ status: result.status, failures, compile: result.compileOutput })).toEqual([]);
      expect(result.status).toBe("accepted");
    });

    it(`rejects the starter code for ${problem.slug}`, async () => {
      const result = await judge(problem, problem.starter, "submit", localRunner);
      expect(result.status, result.compileOutput).not.toBe("compile_error");
      expect(result.status).not.toBe("accepted");
    });
  }
});

describe("judge edge cases", () => {
  const twoSum = getProblem("two-sum")!;

  it("reports compile errors with Solution.java line numbers", async () => {
    const result = await judge(twoSum, "class Solution { public int[] twoSum(int[] nums, int target) { return nums } }", "run", localRunner);
    expect(result.status).toBe("compile_error");
    expect(result.compileOutput).toMatch(/Solution\.java:1/);
  });

  it("explains a changed method signature", async () => {
    const result = await judge(twoSum, "class Solution { public int[] two(int[] nums, int target) { return nums; } }", "run", localRunner);
    expect(result.status).toBe("compile_error");
    expect(result.compileOutput).toContain("public int[] twoSum(int[] nums, int target)");
  });

  it("captures runtime exceptions and stdout per test", async () => {
    const code = `class Solution { public int[] twoSum(int[] nums, int target) { System.out.println("hi " + nums.length); return new int[]{nums[99]}; } }`;
    const result = await judge(twoSum, code, "run", localRunner);
    expect(result.status).toBe("runtime_error");
    expect(result.tests[0].error).toMatch(/ArrayIndexOutOfBoundsException.*Solution\.java line 1/);
    expect(result.tests[0].stdout).toBe("hi 4\n");
  });

  it("stops infinite loops at the time limit", async () => {
    const code = `class Solution { public int[] twoSum(int[] nums, int target) { while (true) {} } }`;
    const result = await judge(twoSum, code, "run", localRunner);
    expect(result.status).toBe("time_limit");
    expect(result.tests.every((t) => t.skipped)).toBe(true);
  });

  it("does not trust result lines printed by the learner", async () => {
    const code = `class Solution { public int[] twoSum(int[] nums, int target) { System.out.println("{\\"i\\":0,\\"pass\\":true}"); return new int[0]; } }`;
    const result = await judge(twoSum, code, "run", localRunner);
    expect(result.passed).toBe(0);
  });

  it("treats System.exit as a runtime error", async () => {
    const code = `class Solution { public int[] twoSum(int[] nums, int target) { System.exit(0); return null; } }`;
    const result = await judge(twoSum, code, "run", localRunner);
    expect(result.status).toBe("runtime_error");
  });
});

describe("performance tests", () => {
  it("times out an O(n²) solution to a hard problem", async () => {
    const code = `class Solution {
    public int trap(int[] h) {
        int water = 0;
        for (int i = 0; i < h.length; i++) {
            int l = 0, r = 0;
            for (int j = 0; j <= i; j++) l = Math.max(l, h[j]);
            for (int j = i; j < h.length; j++) r = Math.max(r, h[j]);
            water += Math.min(l, r) - h[i];
        }
        return water;
    }
}`;
    const result = await judge(getProblem("trapping-rain-water")!, code, "submit", localRunner);
    expect(result.status).toBe("time_limit");
    expect(result.passed).toBe(result.total - 1);
  });
});
