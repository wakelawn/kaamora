"use client";

import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export function AdminCharts({
  bookingsByDay,
  demandByCategory,
}: {
  bookingsByDay: Array<{ day: string; bookings: number }>;
  demandByCategory: Array<{ name: string; count: number }>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border bg-card p-5">
        <h3 className="text-sm font-semibold">Bookings — last 14 days</h3>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={bookingsByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DFE7BF" />
              <XAxis dataKey="day" fontSize={11} tickLine={false} />
              <YAxis allowDecimals={false} fontSize={11} tickLine={false} width={28} />
              <Tooltip />
              <Line type="monotone" dataKey="bookings" stroke="#A4C639" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-5">
        <h3 className="text-sm font-semibold">Demand by category (seeded demo data)</h3>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={demandByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DFE7BF" />
              <XAxis dataKey="name" fontSize={10} tickLine={false} interval={0} angle={-22} height={60} textAnchor="end" />
              <YAxis allowDecimals={false} fontSize={11} tickLine={false} width={28} />
              <Tooltip />
              <Bar dataKey="count" fill="#4C621A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
