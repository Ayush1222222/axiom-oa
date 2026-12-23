"use client";

import { useState } from "react";

const COMPANY_DOMAINS: Record<string, string> = {
  "accenture": "accenture.com",
  "accenture japan": "accenture.com",
  "aidash": "aidash.com",
  "amazon": "amazon.com",
  "amd": "amd.com",
  "arm india": "arm.com",
  "bank of america": "bankofamerica.com",
  "blend": "blend.com",
  "cisco": "cisco.com",
  "cockroach labs": "cockroachlabs.com",
  "d. e. shaw & co": "deshaw.com",
  "entnt": "entnt.in",
  "zomato (eternal)": "zomato.com",
  "fastenal": "fastenal.com",
  "flipkart": "flipkart.com",
  "goldman sachs": "goldmansachs.com",
  "google": "google.com",
  "ibm": "ibm.com",
  "ibm bekasi": "ibm.com",
  "idfc first bank": "idfcfirstbank.com",
  "infosys": "infosys.com",
  "innovacer": "innovaccer.com",
  "jpmorgan chase": "jpmorganchase.com",
  "mathworks": "mathworks.com",
  "microsoft": "microsoft.com",
  "myntra": "myntra.com",
  "nokia": "nokia.com",
  "oracle": "oracle.com",
  "oyo": "oyorooms.com",
  "salesforce": "salesforce.com",
  "sprinklr": "sprinklr.com",
  "squarepoint": "squarepoint-capital.com",
  "standard chartered": "sc.com",
  "tcs": "tcs.com",
  "tekion": "tekion.com",
  "thoughtspot": "thoughtspot.com",
  "tower research": "tower-research.com",
  "uipath": "uipath.com",
  "valuelabs": "valuelabs.com",
  "visa": "visa.com",
  "walmart": "walmart.com",
  "wells fargo": "wellsfargo.com",
  "wipro": "wipro.com",
};

interface CompanyLogoProps {
  company: string;
  color: string;
  size?: "sm" | "md" | "lg";
}

export function CompanyLogo({ company, color, size = "md" }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const domain = COMPANY_DOMAINS[company.trim().toLowerCase()];

  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-lg text-[10px]"
      : size === "lg"
      ? "h-11 w-11 rounded-2xl text-sm"
      : "h-9 w-9 rounded-xl text-xs";

  if (!domain || failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border font-display font-semibold tracking-tight ${dims}`}
        style={{
          borderColor: `${color}40`,
          background: `linear-gradient(135deg, ${color}24, rgba(15,23,42,0.75))`,
          color,
        }}
      >
        {company.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden border border-white/12 bg-white/[0.92] p-1.5 shadow-sm ${dims}`}
      title={company}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
        alt={company}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}
