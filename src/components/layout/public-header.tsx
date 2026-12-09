import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { BadgeCheck, ChevronDown, ShieldCheck, Layers, FileText, Mail, ShieldAlert, Database, Package, FileSearch, Wrench, Calculator } from "lucide-react";
import { PublicAuthActions } from "@/components/layout/public-auth-actions";

const NAV_LINK =
  "inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-teal-600 transition-colors";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-6">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-950 shrink-0">
          <img src="/logo-96.webp" alt="GoCNScout Logo" width={32} height={32} className="h-8 w-8 object-contain" />
          <span>gocnscout</span>
        </Link>

        {/* Navigation Controls */}
        <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Main navigation">
          <Link
            href="/database"
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800 shadow-2xs hover:border-teal-400 hover:bg-teal-100 hover:text-teal-900 transition-all"
          >
            <Database className="h-3.5 w-3.5 text-teal-600" />
            <span>Free Company Database</span>
            <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
              FREE
            </span>
          </Link>
          <Link href="/industries" className={NAV_LINK}>
            Industries
          </Link>
          <Link href="/cities" className={NAV_LINK}>
            Cities
          </Link>
          <Link href="/pricing" className={NAV_LINK}>
            Pricing
          </Link>
          <Link href="/templates" className={NAV_LINK}>
            DIY Templates
          </Link>
          <Link
            href="/get-listed"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 shadow-2xs hover:border-amber-400 hover:bg-amber-100 hover:text-amber-950 transition-all"
          >
            <BadgeCheck className="h-3.5 w-3.5 text-amber-600" />
            <span>For Suppliers</span>
          </Link>
          <Link href="/tools" className={NAV_LINK}>
            Free Tools
          </Link>

          {/* 非一级页面使用 Dropdown 下拉收纳 */}
          <div className="group relative py-4">
            <button className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-teal-600 transition-colors cursor-pointer">
              <span>More</span>
              <ChevronDown className="h-3 w-3 text-slate-400 group-hover:rotate-180 transition-transform duration-200" />
            </button>

            <div className="absolute top-full right-0 mt-1 hidden group-hover:block w-72 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-200/50 animate-in fade-in-50 slide-in-from-top-1 duration-200 z-50">
              <div className="grid gap-0.5">
                <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  For Overseas Buyers
                </div>
                <DropdownItem href="/tools/uscc-decoder" title="Free USCC & License Decoder" description="Verify 18-digit Chinese code & scope verbs" icon={Wrench} />
                <DropdownItem href="/tools/landed-cost-calculator" title="Free Landed Cost Calculator" description="Compare EXW/FOB/DDP & flag low-price traps" icon={Calculator} />
                <DropdownItem href="/sample-report" title="Sample Verification Report" description="Redacted $249 buyer due diligence example" icon={FileSearch} />
                <DropdownItem href="/products" title="Product Directory" description="Browse suppliers by product keyword" icon={Package} />
                <DropdownItem href="/data-license" title="Enterprise Data License" description="Dataset licensing for internal use" icon={ShieldCheck} />
                <DropdownItem href="/china-exporter-database" title="Exporter Guide Directory" description="Baseline cluster mapping guide" icon={Layers} />

                <div className="my-1 border-t border-slate-100" />
                <div className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-amber-600">
                  For Suppliers &amp; Compliance
                </div>
                <DropdownItem href="/get-listed" title="Get Listed (For Suppliers)" description="Apply for verified manufacturer indexing" icon={BadgeCheck} />
                <DropdownItem href="/methodology" title="Normalization Methodology" description="How the records are cleaned" icon={FileText} />
                <DropdownItem href="/data-policy" title="Data Protection Policy" description="Fields, boundaries, and regulations" icon={ShieldAlert} />
                <DropdownItem href="/contact" title="Contact" description="Send us a message" icon={Mail} />
              </div>
            </div>
          </div>
        </nav>

        {/* Right side CTA Button Panel */}
        <PublicAuthActions />
      </div>
    </header>
  );
}

function DropdownItem({ href, title, description, icon: Icon }: { href: string; title: string; description: string; icon: LucideIcon }) {
  return (
    <Link
      href={href}
      className="flex items-start space-x-3 rounded-xl p-2.5 hover:bg-slate-50 text-slate-600 hover:text-teal-600 transition-all duration-200"
    >
      <div className="h-8 w-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center shrink-0 border border-slate-100">
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div>
        <div className="text-xs font-bold text-slate-950 leading-tight">{title}</div>
        <div className="text-[10px] text-slate-500 mt-0.5 leading-normal">{description}</div>
      </div>
    </Link>
  );
}
