"use client";

// 1. Impor React dan ikon yang diperlukan
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

// 2. Definisikan 'props' (properti) yang diterima komponen
type MetricCardProps = {
  title: string;
  value: string;
  unit?: string;
  delta?: string;
  deltaType?: "positive" | "negative" | "neutral";
};

// 3. Buat fungsi komponen. Gunakan 'export default'
export default function MetricCard({
  title,
  value,
  unit,
  delta,
  deltaType = "neutral",
}: MetricCardProps) {
  // 4. Salin-tempel JSX dari app/page.tsx
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-md">
      <div className="text-sm text-gray-400">{title}</div>
      <div className="text-3xl font-bold text-white mt-1">
        {value}
        {unit && <span className="text-xl ml-1 text-gray-300">{unit}</span>}
      </div>
      {delta && (
        <div
          className={`text-sm flex items-center mt-1 ${
            deltaType === "positive"
              ? "text-green-400"
              : deltaType === "negative"
              ? "text-red-400"
              : "text-gray-400"
          }`}
        >
          {deltaType === "positive" ? (
            <TrendingUp size={16} className="mr-1" />
          ) : (
            <TrendingDown size={16} className="mr-1" />
          )}
          {delta}
        </div>
      )}
    </div>
  );
}