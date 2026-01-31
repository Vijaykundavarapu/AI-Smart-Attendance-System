import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface AttendanceRecord {
  id: string;
  status: string;
  confidence: number;
  created_at: string;
  students: {
    name: string;
  } | null;
}

export function AttendanceDashboard() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAttendance = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("attendance")
      .select(`
        id,
        status,
        confidence,
        created_at,
        students ( name )
      `)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setRecords(data);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-bold mb-4">📊 Attendance Records</h2>

      <button
        onClick={fetchAttendance}
        className="mb-4 bg-blue-600 text-white px-4 py-2 rounded"
      >
        🔄 Refresh
      </button>

      {loading && <p>Loading...</p>}

      {!loading && records.length === 0 && (
        <p className="text-gray-500">No attendance records found.</p>
      )}

      {records.length > 0 && (
        <table className="w-full border">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-2">Student Name</th>
              <th className="border p-2">Status</th>
              <th className="border p-2">Confidence</th>
              <th className="border p-2">Time</th>
            </tr>
          </thead>
          <tbody>
            {records.map(r => (
              <tr key={r.id}>
                <td className="border p-2">
                  {r.students?.name ?? "Unknown"}
                </td>
                <td className="border p-2">{r.status}</td>
                <td className="border p-2">
                  {Math.round(r.confidence)}%
                </td>
                <td className="border p-2">
                  {new Date(r.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}