import { createFileRoute, Link } from "@tanstack/react-router";

const PARTS: [string, string][] = [
  ["Who this is for", "This website and the MAKARIOUS GADGETS phone app are the private shop system of MAKARIOUS GADGETS. Only the shop owner and the staff the owner adds can sign in."],
  ["What it keeps about staff", "Your name, email address, phone number if you give one, the sales, returns and stock changes you record, and each time you confirm you are at the shop (the time, whether it succeeded, your distance from the shop and your network address)."],
  ["Your location", "Staff are asked for their location once when they start work, so the system can confirm they are at the shop. It is compared with the shop's position and not followed while you work. The owner is never asked."],
  ["The camera", "In the phone app the camera is used only to read barcodes and IMEI numbers. No photos or video are saved or sent."],
  ["What it keeps about customers", "The name and phone number a customer gives for a receipt, and optionally an email and address, with what they bought, any balance they owe and the warranty on their items."],
  ["Who can see it", "The shop owner sees everything. Staff see the products and prices they need to sell, the customers, and their own sales. Nothing is sold or shared with advertisers."],
  ["Deleting your data", "You can delete your account from Settings, on the website or in the app. Your sign-in and personal details are removed; the shop's sales records are kept without your name, because the shop must keep its accounts. Customers can ask the shop to remove their details."],
  ["Questions", "Ask the shop owner, who controls the records in this system."],
];

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — MAKARIOUS GADGETS" },
      { name: "description", content: "What the MAKARIOUS GADGETS shop system keeps about staff and customers, and how to delete it." },
      { property: "og:title", content: "Privacy policy — MAKARIOUS GADGETS" },
      { property: "og:description", content: "What the MAKARIOUS GADGETS shop system keeps about staff and customers, and how to delete it." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link to="/" className="text-xs font-bold tracking-[0.3em] text-primary">
        MAKARIOUS GADGETS
      </Link>
      <h1 className="mt-2 text-3xl font-bold">Privacy policy</h1>
      {PARTS.map(([title, body]) => (
        <section key={title} className="mt-6">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
        </section>
      ))}
    </main>
  ),
});
