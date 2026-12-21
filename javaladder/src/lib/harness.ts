import type { Problem, TestCase } from "./problems";

/**
 * Builds the Java sources for one judge run: the learner's Solution.java, a generated
 * Main.java that calls the method once per test, and support classes. Main prints one
 * line per test, prefixed with a per-run tag that the learner's code never sees in
 * source, so ordinary System.out output can't be mistaken for a result.
 */

export type JavaFile = { name: string; content: string };

const CHECK_AND_GEN = String.raw`
class Check {
    static boolean eq(Object a, Object b) {
        if (a instanceof Number && b instanceof Number
                && (a instanceof Double || a instanceof Float || b instanceof Double || b instanceof Float)) {
            return Math.abs(((Number) a).doubleValue() - ((Number) b).doubleValue()) < 1e-5;
        }
        return java.util.Objects.deepEquals(a, b);
    }

    static String show(Object o) {
        String s;
        if (o == null) s = "null";
        else if (o instanceof String) s = "\"" + o + "\"";
        else if (o instanceof Character) s = "'" + o + "'";
        else if (o instanceof int[]) s = java.util.Arrays.toString((int[]) o);
        else if (o instanceof long[]) s = java.util.Arrays.toString((long[]) o);
        else if (o instanceof double[]) s = java.util.Arrays.toString((double[]) o);
        else if (o instanceof boolean[]) s = java.util.Arrays.toString((boolean[]) o);
        else if (o instanceof char[]) s = java.util.Arrays.toString((char[]) o);
        else if (o instanceof Object[]) s = java.util.Arrays.deepToString((Object[]) o);
        else s = String.valueOf(o);
        if (!(o instanceof String)) s = s.replace(", ", ",");
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }
}

class Gen {
    static int[] seq(int n) { return seqFrom(0, n); }
    static int[] seqFrom(int start, int n) {
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = start + i;
        return a;
    }
    static int[] fill(int n, int v) {
        int[] a = new int[n];
        java.util.Arrays.fill(a, v);
        return a;
    }
    static int[] walls(int n, int h) {
        int[] a = new int[n];
        a[0] = h;
        a[n - 1] = h;
        return a;
    }
    static String repeat(String s, int n) { return s.repeat(n); }
    static String letters(int n) {
        StringBuilder sb = new StringBuilder(n);
        for (int i = 0; i < n; i++) sb.append((char) ('a' + i % 26));
        return sb.toString();
    }
    static char[][] grid(String... rows) {
        char[][] g = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) g[i] = rows[i].toCharArray();
        return g;
    }
    static char[][] landGrid(int rows, int cols) {
        char[][] g = new char[rows][cols];
        for (char[] row : g) java.util.Arrays.fill(row, '1');
        return g;
    }
}
`;

const LIST_NODE = String.raw`public class ListNode {
    public int val;
    public ListNode next;
    public ListNode() {}
    public ListNode(int val) { this.val = val; }
    public ListNode(int val, ListNode next) { this.val = val; this.next = next; }

    public static ListNode of(int... vals) {
        ListNode dummy = new ListNode();
        ListNode cur = dummy;
        for (int v : vals) { cur.next = new ListNode(v); cur = cur.next; }
        return dummy.next;
    }

    @Override public boolean equals(Object o) {
        if (!(o instanceof ListNode)) return false;
        ListNode a = this, b = (ListNode) o;
        int guard = 0;
        while (a != null && b != null) {
            if (a.val != b.val) return false;
            a = a.next; b = b.next;
            if (++guard > 1_000_000) return false;
        }
        return a == null && b == null;
    }

    @Override public int hashCode() { return val; }

    @Override public String toString() {
        StringBuilder sb = new StringBuilder("[");
        ListNode cur = this;
        int n = 0;
        while (cur != null && n < 100) {
            if (n > 0) sb.append(",");
            sb.append(cur.val);
            cur = cur.next;
            n++;
        }
        if (cur != null) sb.append(",…");
        return sb.append("]").toString();
    }
}
`;

function testBlock(problem: Problem, test: TestCase, index: number) {
  return `        {
            Object expected = null, actual = null;
            String error = null;
            buf.reset();
            long t0 = System.nanoTime();
            try {
                expected = ${test.expected};
                actual = new Solution().${problem.method}(${test.args});
            } catch (Throwable e) {
                error = describe(e);
            }
            long ms = (System.nanoTime() - t0) / 1_000_000;
            System.out.flush();
            report(${index}, error == null && Check.eq(actual, expected), Check.show(actual), Check.show(expected), error, ms, buf);
        }`;
}

export function buildMain(problem: Problem, tests: TestCase[], indexes: number[]) {
  return `import java.io.*;
import java.util.*;

public class Main {
    static PrintStream OUT;
    static String TAG;

    public static void main(String[] args) throws Exception {
        TAG = args.length > 0 ? args[0] : "@@JL@@";
        OUT = new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8");
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        PrintStream capture = new PrintStream(buf, true, "UTF-8");
        System.setOut(capture);
        System.setErr(capture);
${tests.map((t, i) => testBlock(problem, t, indexes[i])).join("\n")}
        OUT.println(TAG + "{\\"done\\":true}");
        OUT.flush();
        Runtime.getRuntime().halt(0);
    }

    static String describe(Throwable e) {
        String where = "";
        for (StackTraceElement el : e.getStackTrace()) {
            if ("Solution".equals(el.getClassName()) || el.getClassName().startsWith("Solution$")) {
                where = " (Solution.java line " + el.getLineNumber() + ")";
                break;
            }
        }
        return e.toString() + where;
    }

    static void report(int i, boolean pass, String actual, String expected, String error, long ms, ByteArrayOutputStream buf) throws Exception {
        String stdout = buf.toString("UTF-8");
        if (stdout.length() > 2000) stdout = stdout.substring(0, 2000) + "…";
        OUT.println(TAG + "{\\"i\\":" + i + ",\\"pass\\":" + pass + ",\\"ms\\":" + ms
            + ",\\"actual\\":" + q(actual) + ",\\"expected\\":" + q(expected)
            + ",\\"error\\":" + (error == null ? "null" : q(error)) + ",\\"stdout\\":" + q(stdout) + "}");
        OUT.flush();
    }

    static String q(String s) {
        StringBuilder sb = new StringBuilder("\\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"': sb.append("\\\\\\""); break;
                case '\\\\': sb.append("\\\\\\\\"); break;
                case '\\n': sb.append("\\\\n"); break;
                case '\\r': sb.append("\\\\r"); break;
                case '\\t': sb.append("\\\\t"); break;
                default:
                    if (c < 0x20) sb.append(String.format("\\\\u%04x", (int) c));
                    else sb.append(c);
            }
        }
        return sb.append("\\"").toString();
    }
}
${CHECK_AND_GEN}`;
}

export function buildFiles(problem: Problem, code: string, tests: TestCase[], indexes: number[]): JavaFile[] {
  const files: JavaFile[] = [
    { name: "Solution.java", content: code },
    { name: "Main.java", content: buildMain(problem, tests, indexes) },
  ];
  if (problem.support?.includes("ListNode")) files.push({ name: "ListNode.java", content: LIST_NODE });
  return files;
}
