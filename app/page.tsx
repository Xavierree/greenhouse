"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Sprout,
  BarChart3,
  CloudRain,
  Brain,
  Cpu,
  History,
  Settings2,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Toaster, toast } from "react-hot-toast";

// --- Impor Komponen Kustom & Klien Supabase ---
// PERBAIKAN: Menggunakan alias path (sesuai tsconfig.json)
import MetricCard from "@/app/components/MetricCard";
import { supabase } from "@/lib/supabaseClient";

// --- Tipe Data (TypeScript) ---
// (Tipe data untuk data yang KITA HITUNG, bukan dari Supabase)
type ActuatorRecommendation = {
  final_status: string;
  final_reco: string;
  future_temp: number;
  future_humidity: number;
  fan_on: boolean;
  lamp_on: boolean;
  pump_on: boolean;
};

type GrowthPrediction = {
  growth_status: string;
  growth_confidence: number;
  growth_issues: string[];
};

// Tipe data untuk data LANGSUNG dari tabel Supabase
// (Sesuaikan ini dengan skema tabel Anda)
type SensorData = {
  id?: number;
  created_at?: string;
  temp: number;
  humidity: number;
  soil_moisture: number;
  light: number;
  ext_temp: number;
  ext_humidity: number;
  aqi: number;
  pm25: number;
};

type ActuatorMetrics = {
  id?: number;
  created_at?: string;
  fan_rpm: number;
  lamp_watt: number;
  pump_psi: number;
};

type ActuatorControl = {
  id: number;
  fan_on: boolean;
  lamp_on: boolean;
  pump_on: boolean;
};

// --- Fungsi Logika (Sekarang dijalankan di frontend) ---

// MODEL 1: Rekomendasi Aktuator (dijalankan di browser)
const getMlActuatorRecommendation = (
  sensorData: SensorData
): ActuatorRecommendation => {
  const { temp, humidity, soil_moisture, light, ext_temp, ext_humidity, aqi } =
    sensorData;

  let statuses: string[] = [];
  let recommendations: string[] = [];

  if (ext_temp > 33.0 && ext_humidity < 45.0 && soil_moisture < 55.0) {
    statuses.push("Siaga Kemarau (Eksternal)");
    if (!recommendations.includes("Nyalakan Pompa Air")) {
      recommendations.push("Nyalakan Pompa Air");
    }
  }
  if (aqi >= 3) {
    statuses.push("Cuaca Buruk (Polusi Tinggi)");
    if (!recommendations.includes("Nyalakan Kipas")) {
      recommendations.push("Nyalakan Kipas");
    }
  }
  if (temp > 30.0) {
    statuses.push("Stres Panas (Internal)");
    if (!recommendations.includes("Nyalakan Kipas")) {
      recommendations.push("Nyalakan Kipas");
    }
  }
  if (soil_moisture < 50.0) {
    statuses.push("Tanah Kering (Internal)");
    if (!recommendations.includes("Nyalakan Pompa Air")) {
      recommendations.push("Nyalakan Pompa Air");
    }
  }
  if (humidity > 78.0) {
    statuses.push("Terlalu Lembap (Internal)");
    if (!recommendations.includes("Nyalakan Kipas")) {
      recommendations.push("Nyalakan Kipas");
    }
  }
  if (light < 400) {
    statuses.push("Kurang Cahaya (Internal)");
    if (!recommendations.includes("Nyalakan Lampu")) {
      recommendations.push("Nyalakan Lampu");
    }
  }

  const final_status = statuses.length ? statuses.join(", ") : "Optimal";
  const final_reco = recommendations.length
    ? [...new Set(recommendations)].join(", ")
    : "Tidak ada tindakan diperlukan.";

  const future_temp = temp + Math.random() * (1.5 - 0.5) + 0.5; // Ini masih dummy
  const future_humidity = humidity - Math.random() * (3 - 1) + 1; // Ini masih dummy

  const fan_on = final_reco.includes("Kipas");
  const lamp_on = final_reco.includes("Lampu");
  const pump_on = final_reco.includes("Pompa");

  return {
    final_status,
    final_reco,
    future_temp,
    future_humidity,
    fan_on,
    lamp_on,
    pump_on,
  };
};

// MODEL 2: Prediksi Pertumbuhan (dijalankan di browser)
const getMlGrowthPrediction = (
  metrics: ActuatorMetrics
): GrowthPrediction => {
  const { fan_rpm, lamp_watt, pump_psi } = metrics;
  let growth_status = "Optimal";
  let growth_confidence = Math.random() * (99 - 85) + 85; // Dummy confidence
  let growth_issues: string[] = [];

  if (fan_rpm > 2000) {
    growth_issues.push("Terdeteksi Stres Suhu (Panas)");
    growth_confidence -= 15;
  }
  if (lamp_watt > 50) {
    growth_issues.push("Terdeteksi Stres Cahaya (Buatan)");
    growth_confidence -= 10;
  }
  if (pump_psi > 25) {
    growth_issues.push("Terdeteksi Stres Air (Kering)");
    growth_confidence -= 20;
  }

  if (growth_issues.length) {
    growth_status = "Sub-Optimal";
    growth_confidence = Math.max(growth_confidence, 30.0);
  }

  return { growth_status, growth_confidence, growth_issues };
};

// --- Komponen Bantuan (Pengganti 'st.metric', 'st.header', dll.) ---

// st.header
const SectionHeader = ({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) => (
  <h2 className="text-2xl font-semibold text-gray-100 flex items-center mb-4">
    {icon}
    <span className="ml-2">{title}</span>
  </h2>
);

// st.toggle
const Switch = ({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) => (
  <div className="flex items-center justify-between my-2">
    <label htmlFor={label} className="text-gray-200">
      {label}
    </label>
    <button
      id={label}
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${
        checked ? "bg-green-500" : "bg-gray-600"
      }`}
    >
      <span
        className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  </div>
);

// st.expander
const Accordion = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border border-gray-700 rounded-lg">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3 text-left text-gray-200 flex justify-between items-center"
      >
        {title}
        <span
          className={`transform transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>
      {isOpen && <div className="p-3 border-t border-gray-700">{children}</div>}
    </div>
  );
};

// Helper untuk AQI
const getAqiLabel = (aqi_val: number) => {
  if (aqi_val === 1) return "Baik";
  if (aqi_val === 2) return "Sedang";
  return "Buruk";
};

// --- Komponen Utama Halaman ---
export default function GreenhouseDashboard() {
  // === STATE UNTUK DATA LIVE ===
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [actuatorMetrics, setActuatorMetrics] =
    useState<ActuatorMetrics | null>(null);
  const [actuatorControl, setActuatorControl] =
    useState<ActuatorControl | null>(null);
  const [chartData, setChartData] = useState<SensorData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // === EFEK UNTUK MENGAMBIL DATA AWAL & REALTIME ===
  useEffect(() => {
    // 1. Fungsi untuk mengambil data awal saat halaman dimuat
    const fetchInitialData = async () => {
      setIsLoading(true);

      // Ambil 1 data sensor terakhir
      const { data: sensor, error: sensorError } = await supabase
        .from("sensor_data") // GANTI NAMA TABEL INI
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      // Ambil 1 data metrik aktuator terakhir
      const { data: metrics, error: metricsError } = await supabase
        .from("actuator_metrics") // GANTI NAMA TABEL INI
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      // Ambil 1 baris status kontrol (asumsi id = 1)
      const { data: control, error: controlError } = await supabase
        .from("actuator_control") // GANTI NAMA TABEL INI
        .select("*")
        .eq("id", 1) // Asumsi Anda punya 1 baris dengan id=1
        .single();

      // Ambil 50 data sensor terakhir untuk chart
      const { data: chart, error: chartError } = await supabase
        .from("sensor_data")
        .select("created_at, temp, humidity, soil_moisture, light")
        .order("created_at", { ascending: false })
        .limit(50);

      if (sensor) setSensorData(sensor);
      if (metrics) setActuatorMetrics(metrics);
      if (control) setActuatorControl(control);
      if (chart) setChartData(chart.reverse()); // Balik agar chart dari kiri ke kanan

      if (sensorError) console.error("Error sensor:", sensorError.message);
      if (metricsError) console.error("Error metrics:", metricsError.message);
      if (controlError) console.error("Error control:", controlError.message);
      if (chartError) console.error("Error chart:", chartError.message);

      setIsLoading(false);
    };

    fetchInitialData();

    // 2. Siapkan listener realtime Supabase
    const sensorChannel = supabase
      .channel("sensor_data_listener")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sensor_data" },
        (payload) => {
          console.log("Data sensor baru diterima!", payload.new);
          // Update data sensor terbaru
          setSensorData(payload.new as SensorData);
          // Tambahkan data ke chart (dan pastikan tidak lebih dari 50)
          setChartData((currentChartData) => {
            const updatedChart = [...currentChartData, payload.new as SensorData];
            if (updatedChart.length > 50) {
              return updatedChart.slice(1); // Hapus data terlama
            }
            return updatedChart;
          });
        }
      )
      .subscribe();

    const metricsChannel = supabase
      .channel("actuator_metrics_listener")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "actuator_metrics" },
        (payload) => {
          console.log("Data metrik baru diterima!", payload.new);
          setActuatorMetrics(payload.new as ActuatorMetrics);
        }
      )
      .subscribe();

    const controlChannel = supabase
      .channel("actuator_control_listener")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "actuator_control" },
        (payload) => {
          console.log("Status kontrol diperbarui!", payload.new);
          setActuatorControl(payload.new as ActuatorControl);
        }
      )
      .subscribe();

    // 3. Cleanup listener saat komponen di-unmount
    return () => {
      supabase.removeChannel(sensorChannel);
      supabase.removeChannel(metricsChannel);
      supabase.removeChannel(controlChannel);
    };
  }, []); // [] = Jalankan sekali saat komponen dimuat

  // === FUNGSI UNTUK KONTROL MANUAL (OVERDRIVE) ===
  const handleManualControlChange = async (
    actuator: "fan_on" | "lamp_on" | "pump_on",
    value: boolean
  ) => {
    // 1. Update state lokal secara optimis
    const newControlState = { ...actuatorControl!, [actuator]: value };
    setActuatorControl(newControlState as ActuatorControl);

    // 2. Kirim update ke Supabase
    const { error } = await supabase
      .from("actuator_control")
      .update({ [actuator]: value })
      .eq("id", 1); // Target baris dengan id=1

    if (error) {
      toast.error(`Gagal update ${actuator}`);
      console.error(error);
      // Rollback jika gagal? (opsional)
    } else {
      toast.success(`${actuator} ${value ? "dinyalakan" : "dimatikan"}`);
    }
  };

  // === HITUNG NILAI DERIVATIF (REKOMENDASI AI, DLL.) ===
  // Gunakan useMemo agar tidak dihitung ulang setiap render,
  // kecuali jika data sensor berubah.
  const aiRecommendation = useMemo(() => {
    if (!sensorData) return null; // Jangan hitung jika data belum ada
    return getMlActuatorRecommendation(sensorData);
  }, [sensorData]);

  const growthPrediction = useMemo(() => {
    if (!actuatorMetrics) return null; // Jangan hitung jika data belum ada
    return getMlGrowthPrediction(actuatorMetrics);
  }, [actuatorMetrics]);

  // === TAMPILKAN UI (RENDER) ===
  // Tampilkan loading jika data awal belum siap
  if (isLoading) {
    return (
      <div className="bg-gray-900 text-gray-100 min-h-screen p-8 flex justify-center items-center">
        <h1 className="text-2xl">Memuat data dari Supabase...</h1>
      </div>
    );
  }

  // Jika data sudah ada, tampilkan dashboard
  return (
    <div className="bg-gray-900 text-gray-100 min-h-screen p-4 md:p-8">
      <Toaster position="top-right" reverseOrder={false} />

      {/* JUDUL */}
      <h1 className="text-3xl font-bold text-white flex items-center mb-2">
        <Sprout size={32} className="text-green-400 mr-3" />
        Dashboard Smart Greenhouse (LIVE)
      </h1>
      <p className="text-gray-400 mb-8">
        Monitoring dan Prediksi Kondisi Greenhouse berbasis IoT dan Machine Learning
      </p>

      {/* Grid Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* === KOLOM KIRI & TENGAH (2/3) === */}
        <div className="lg:col-span-2 space-y-6">
          {/* BAGIAN 1: KPI Internal */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <SectionHeader
              icon={<BarChart3 size={24} className="text-blue-400" />}
              title="Kondisi Internal Saat Ini"
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetricCard
                title="Suhu Udara"
                value={sensorData?.temp.toFixed(1) ?? "N/A"}
                unit="°C"
              />
              <MetricCard
                title="Kelembapan Udara"
                value={sensorData?.humidity.toFixed(1) ?? "N/A"}
                unit="%"
              />
              <MetricCard
                title="Kelembapan Tanah"
                value={sensorData?.soil_moisture.toFixed(1) ?? "N/A"}
                unit="%"
              />
              <MetricCard
                title="Intensitas Cahaya"
                value={sensorData?.light.toFixed(0) ?? "N/A"}
                unit="lux"
              />
            </div>
          </div>

          {/* BAGIAN 1.5: KPI Eksternal */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <SectionHeader
              icon={<CloudRain size={24} className="text-indigo-400" />}
              title="Kondisi Eksternal (Data API Cuaca)"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MetricCard
                title="Suhu Eksternal"
                value={sensorData?.ext_temp.toFixed(1) ?? "N/A"}
                unit="°C"
              />
              <MetricCard
                title="Kelembapan Eksternal"
                value={sensorData?.ext_humidity.toFixed(1) ?? "N/A"}
                unit="%"
              />
              <MetricCard
                title="Kualitas Udara (AQI)"
                value={getAqiLabel(sensorData?.aqi ?? 0)}
                delta={`${sensorData?.pm25.toFixed(1) ?? "N/A"} μg/m³ (PM2.5)`}
                deltaType={
                  (sensorData?.aqi ?? 0) >= 3
                    ? "negative"
                    : (sensorData?.aqi ?? 0) === 2
                    ? "neutral"
                    : "positive"
                }
              />
            </div>
          </div>

          {/* BAGIAN 2 KIRI: Analisis AI */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <SectionHeader
              icon={<Brain size={24} className="text-teal-400" />}
              title="Analisis AI (Model 1)"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-300 mb-2">
                  Prediksi Status
                </h3>
                <div
                  className={`p-3 rounded-lg ${
                    aiRecommendation?.final_status === "Optimal"
                      ? "bg-green-800"
                      : "bg-yellow-800"
                  }`}
                >
                  <span className="font-bold">
                    {aiRecommendation?.final_status ?? "Menghitung..."}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-300 mb-2">
                  Rekomendasi Tindakan
                </h3>
                <div className="p-3 rounded-lg bg-blue-800">
                  <span className="font-bold">
                    {aiRecommendation?.final_reco ?? "Menghitung..."}
                  </span>
                </div>
              </div>
            </div>
            {/* Forecasting */}
            <h3 className="text-lg font-semibold text-gray-300 mt-6 mb-2">
              Prediksi 1 Jam ke Depan (Forecasting - Dummy)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MetricCard
                title="Prediksi Suhu"
                value={aiRecommendation?.future_temp.toFixed(1) ?? "N/A"}
                unit="°C"
              />
              <MetricCard
                title="Prediksi Kelembapan"
                value={aiRecommendation?.future_humidity.toFixed(1) ?? "N/A"}
                unit="%"
              />
            </div>
          </div>

          {/* BAGIAN 3: Histori Sensor */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <SectionHeader
              icon={<History size={24} className="text-purple-400" />}
              title="Histori Sensor (Live)"
            />
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#4B5563" />
                  <XAxis dataKey="created_at" stroke="#9CA3AF" tickFormatter={(timeStr) => new Date(timeStr).toLocaleTimeString()} />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "none",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="temp"
                    name="Suhu"
                    stroke="#F87171"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="humidity"
                    name="Kelembapan"
                    stroke="#3B82F6"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* BAGIAN 4: Prediksi Pertumbuhan */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <SectionHeader
              icon={<Settings2 size={24} className="text-orange-400" />}
              title="Prediksi Pertumbuhan Tanaman (Model ML 2)"
            />
            <p className="text-gray-400 mb-4">
              Model ML kedua ini HANYA menggunakan data kinerja aktuator
              (RPM, Watt, PSI) untuk mengevaluasi dan memprediksi status
              pertumbuhan tanaman.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <h3 className="text-lg font-semibold text-gray-300 mb-2">
                  Hasil Prediksi
                </h3>
                <div
                  className={`p-3 rounded-lg mb-4 ${
                    growthPrediction?.growth_status === "Optimal"
                      ? "bg-green-800"
                      : "bg-red-800"
                  }`}
                >
                  <span className="font-bold">
                    {growthPrediction?.growth_status ?? "Menghitung..."}
                  </span>
                </div>
                <MetricCard
                  title="Tingkat Kepercayaan"
                  value={growthPrediction?.growth_confidence.toFixed(1) ?? "N/A"}
                  unit="%"
                />
              </div>
              <div className="md:col-span-2">
                <h3 className="text-lg font-semibold text-gray-300 mb-2">
                  Faktor yang Mempengaruhi (dari Aktuator)
                </h3>
                {!growthPrediction?.growth_issues ||
                growthPrediction.growth_issues.length === 0 ? (
                  <div className="flex items-center p-3 rounded-lg bg-gray-700">
                    <CheckCircle size={20} className="text-green-400 mr-2" />
                    <span>Tidak ada tanda-tanda stres terdeteksi.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {growthPrediction.growth_issues.map((issue, index) => (
                      <div
                        key={index}
                        className="flex items-center p-3 rounded-lg bg-yellow-800"
                      >
                        <AlertTriangle
                          size={20}
                          className="text-yellow-300 mr-2"
                        />
                        <span>{issue}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <Accordion title="Lihat Fitur (Input) yang Digunakan Model Ini">
                    <pre className="bg-gray-900 p-3 rounded-md text-sm text-yellow-300">
                      {JSON.stringify(
                        {
                          "fitur_1_rpm_kipas": actuatorMetrics?.fan_rpm ?? 0,
                          "fitur_2_watt_lampu":
                            actuatorMetrics?.lamp_watt.toFixed(1) ?? 0.0,
                          "fitur_3_psi_pompa":
                            actuatorMetrics?.pump_psi.toFixed(1) ?? 0.0,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </Accordion>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* === KOLOM KANAN (1/3) === */}
        <div className="lg:col-span-1 space-y-6">
          {/* BAGIAN 2 KANAN: Monitoring & Overdrive */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg sticky top-8">
            <SectionHeader
              icon={<Cpu size={24} className="text-pink-400" />}
              title="Status & Kontrol Aktuator"
            />

            <h3 className="text-lg font-semibold text-gray-300 mb-3">
              Monitoring Kinerja (Live)
            </h3>

            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-gray-200">Kipas (Fan):</span>
              <span
                className={`font-bold ${
                  actuatorControl?.fan_on ? "text-green-400" : "text-red-400"
                }`}
              >
                {actuatorControl?.fan_on ? "🟢 MENYALA" : "🔴 MATI"}
              </span>
            </div>
            <MetricCard
              title="Kecepatan Kipas"
              value={actuatorMetrics?.fan_rpm.toString() ?? "N/A"}
              unit="RPM"
            />

            <div className="flex items-center justify-between mt-4 mb-2">
              <span className="font-semibold text-gray-200">
                Lampu (Grow Light):
              </span>
              <span
                className={`font-bold ${
                  actuatorControl?.lamp_on ? "text-green-400" : "text-red-400"
                }`}
              >
                {actuatorControl?.lamp_on ? "🟢 MENYALA" : "🔴 MATI"}
              </span>
            </div>
            <MetricCard
              title="Konsumsi Daya Lampu"
              value={actuatorMetrics?.lamp_watt.toFixed(1) ?? "N/A"}
              unit="Watt"
            />

            <div className="flex items-center justify-between mt-4 mb-2">
              <span className="font-semibold text-gray-200">Pompa Air:</span>
              <span
                className={`font-bold ${
                  actuatorControl?.pump_on ? "text-green-400" : "text-red-400"
                }`}
              >
                {actuatorControl?.pump_on ? "🟢 MENYALA" : "🔴 MATI"}
              </span>
            </div>
            <MetricCard
              title="Tekanan Pompa"
              value={actuatorMetrics?.pump_psi.toFixed(1) ?? "N/A"}
              unit="PSI"
            />

            <hr className="my-6 border-gray-600" />

            {/* Kontrol Manual (Overdrive) */}
            <h3 className="text-lg font-semibold text-gray-300 mb-2">
              🕹️ Kontrol Manual (Overdrive)
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              Ambil alih kontrol. Perubahan akan dikirim ke Supabase & ESP32.
            </p>

            <div className="space-y-3">
              <Switch
                label="Kipas (Fan)"
                checked={actuatorControl?.fan_on ?? false}
                onCheckedChange={(value) =>
                  handleManualControlChange("fan_on", value)
                }
              />
              <Switch
                label="Lampu (Grow Light)"
                checked={actuatorControl?.lamp_on ?? false}
                onCheckedChange={(value) =>
                  handleManualControlChange("lamp_on", value)
                }
              />
              <Switch
                label="Pompa Air"
                checked={actuatorControl?.pump_on ?? false}
                onCheckedChange={(value) =>
                  handleManualControlChange("pump_on", value)
                }
              />
            </div>
            
            <p className="text-xs text-gray-500 mt-4">
              (Rekomendasi AI: 
              Kipas: {aiRecommendation?.fan_on ? 'ON' : 'OFF'}, 
              Lampu: {aiRecommendation?.lamp_on ? 'ON' : 'OFF'}, 
              Pompa: {aiRecommendation?.pump_on ? 'ON' : 'OFF'})
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}