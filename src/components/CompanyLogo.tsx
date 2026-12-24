"use client";

import { useEffect, useRef, useState } from "react";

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

// Google answers with a 16px grey globe when it has no logo; initials look better.
const isLogo = (img: HTMLImageElement) => img.naturalWidth > 16;

export function CompanyLogo({ company, color, size = "md" }: CompanyLogoProps) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const domain = COMPANY_DOMAINS[company.trim().toLowerCase()];

  // The image can finish before React starts listening for it.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && isLogo(img)) setLoaded(true);
  }, []);

  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-lg text-[10px]"
      : size === "lg"
        ? "h-11 w-11 rounded-2xl text-sm"
        : "h-9 w-9 rounded-xl text-xs";

  // The initials show until the logo has arrived, and stay if it never does.
  return (
    <span
      aria-hidden="true"
      title={company}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border font-semibold tracking-tight ${dims}`}
      style={{
        // Light letters: several brand colours are too dark to read on this page.
        borderColor: `${color}8c`,
        background: `linear-gradient(135deg, ${color}73, rgba(15,23,42,0.75))`,
        color: "#f1f5f9",
      }}
    >
      {company.slice(0, 2).toUpperCase()}
      {domain && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
          alt=""
          onLoad={(e) => setLoaded(isLogo(e.currentTarget))}
          loading="lazy"
          className={`absolute inset-0 h-full w-full bg-white object-contain p-1.5 ${loaded ? "" : "opacity-0"}`}
        />
      )}
    </span>
  );
}
