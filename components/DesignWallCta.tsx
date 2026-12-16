import Link from "next/link";

// The calculator call-to-action shown on every guide. It appears twice: once directly
// after the intro, so a reader who has started the guide can open the calculator
// without scrolling to the end, and once at the end. Both point at the calculator home,
// where the wall is built. Calculator use is measured by the `calculator_used` event
// (components/Calculator.tsx), so this block is judged by that event on guide landings.
export default function DesignWallCta({ className = "mt-8" }: { className?: string }) {
  return (
    <div className={`${className} rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center`}>
      <div className="font-semibold text-slate-900">Design your wall in 30 seconds</div>
      <p className="mt-1 text-sm text-slate-600">Base width, factors of safety, materials and cost, all free.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
        <Link href="/" className="inline-block rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
          Open the calculator
        </Link>
        <Link href="/find-a-pro" className="inline-block rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Find a local pro
        </Link>
      </div>
    </div>
  );
}
