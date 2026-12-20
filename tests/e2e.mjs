// End-to-end smoke test. Start the app with MESSAGING_DRY_RUN=1 and CRON_SECRET=cronsecret1234567890, logging to /tmp/server.log, then: node tests/e2e.mjs
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = "http://localhost:3000";
const shots = "/home/user/e2e/shots";
const log = () => fs.readFileSync("/tmp/server.log", "utf8");
const lastLink = () => [...log().matchAll(/http:\/\/localhost:3000\/r\/([A-Za-z0-9_-]+)/g)].pop()[0];

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const step = async (name, fn) => { await fn(); await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); console.log("✓", name); };

await step("01-landing", async () => { await page.goto(BASE); await page.getByText("More 5-star reviews").waitFor(); });
await step("02-signup", async () => {
  await page.goto(`${BASE}/signup`);
  await page.fill("#name", "Dana Owner");
  await page.fill("#businessName", "Sunny Dental");
  await page.selectOption("#industry", "clinic");
  await page.fill("#email", `owner${Date.now()}@example.com`);
  await page.fill("#password", "password123");
  await page.click("button:has-text('Create account')");
  await page.waitForURL(/settings\?welcome=1/);
});
await step("03-settings-saved", async () => {
  await page.fill("#googleReviewUrl", "ChIJN1t_tDeuEmsRUsoyG83frY4");
  await page.click("button:has-text('Save settings')");
  await page.getByText("Settings saved.").waitFor();
});
await step("04-customers", async () => {
  await page.goto(`${BASE}/dashboard/customers`);
  await page.fill("input[name=name]", "Maria Lopez");
  await page.fill("input[name=phone]", "555-201-3344");
  await page.click("button:has-text('Add customer')");
  await page.getByText(/Sent a text to Maria Lopez/).waitFor();
  await page.fill("textarea[name=csv]", "name,email,phone\nJohn Smith,john@example.com,\nAva Chen,,+1 (555) 777-1212\nBad Row,,\n");
  await page.click("button:has-text('Import customers')");
  await page.getByText(/Imported 2 customers.*1 row skipped/).waitFor();
});
const happyLink = lastLink();
await step("05-bulk-send", async () => {
  await page.reload();
  await page.click("button:has-text('Ask all new customers')");
  await page.getByText(/Sent 2 of 2 requests/).waitFor();
});
const unhappyLink = lastLink();

const cust = await browser.newPage({ viewport: { width: 420, height: 860 } });
await cust.goto(happyLink);
await cust.getByText("Maria, how was your experience?").waitFor();
await cust.screenshot({ path: `${shots}/06-customer-rate.png` });
await cust.click("button[aria-label='5 stars']");
await cust.getByText("Post a review on Google").waitFor();
await cust.screenshot({ path: `${shots}/07-customer-happy.png` });
const res = await cust.request.get(`${happyLink}/go/google`, { maxRedirects: 0 });
console.log("✓ google redirect", res.status(), res.headers().location);

await cust.goto(unhappyLink);
await cust.click("button[aria-label='2 stars']");
await cust.fill("textarea", "Waited 40 minutes past my appointment time.");
await cust.screenshot({ path: `${shots}/08-customer-unhappy.png` });
await cust.click("button:has-text('Send privately')");
await cust.getByText("The team has your message").waitFor();
console.log("✓ private feedback; public links still shown:", await cust.getByText("Post a review on Google").isVisible());

await step("09-feedback-inbox", async () => { await page.goto(`${BASE}/dashboard/feedback`); await page.getByText("Waited 40 minutes").waitFor(); });
await step("10-reviews-ai-draft", async () => {
  await page.goto(`${BASE}/dashboard/reviews`);
  await page.fill("input[name=authorName]", "Tom Becker");
  await page.selectOption("select[name=rating]", "2");
  await page.fill("textarea[name=text]", "Front desk was rude and my filling still hurts.");
  await page.click("button:has-text('Add review')");
  await page.getByText("Review added").waitFor();
  await page.click("button:has-text('Draft reply with AI')");
  await page.getByText(/draft ready/i).first().waitFor();
});
await step("11-reviews-replied", async () => {
  await page.click("button:has-text('Save & mark replied')");
  await page.getByText("Marked as replied").waitFor();
});
await step("12-requests", async () => { await page.goto(`${BASE}/dashboard/requests`); await page.getByText("Went to review site").waitFor(); });
await step("13-overview", async () => { await page.goto(`${BASE}/dashboard`); });
await step("14-billing", async () => { await page.goto(`${BASE}/dashboard/billing`); await page.getByText("Free trial").first().waitFor(); });

// API + cron
await page.goto(`${BASE}/dashboard/settings`);
const apiKey = (await page.locator("pre").innerText()).match(/Bearer (gb_\w+)/)[1];
const api = await page.request.post(`${BASE}/api/v1/customers`, { headers: { Authorization: `Bearer ${apiKey}` }, data: { name: "Zapier Person", email: "zap@example.com" } });
console.log("✓ API", api.status(), await api.text());
const bad = await page.request.post(`${BASE}/api/v1/customers`, { headers: { Authorization: "Bearer nope" }, data: {} });
console.log("✓ API bad key", bad.status());
const cron = await page.request.get(`${BASE}/api/cron/follow-ups`, { headers: { Authorization: "Bearer cronsecret1234567890" } });
console.log("✓ cron", cron.status(), await cron.text());
const cronBad = await page.request.get(`${BASE}/api/cron/follow-ups`);
console.log("✓ cron no auth", cronBad.status());
const loggedOut = await browser.newPage();
await loggedOut.goto(`${BASE}/dashboard`);
console.log("✓ logged-out redirect ->", loggedOut.url());
await browser.close();
