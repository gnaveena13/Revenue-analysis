import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { MOCK_DATA, computeTransactionMetrics } from "@/lib/mock-data";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area, Line
} from "recharts";
import { IndianRupee, Users, CreditCard, AlertCircle, RefreshCw, Activity, ArrowUpRight, TrendingUp, Download } from "lucide-react";
import * as XLSX from 'xlsx';

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function Dashboard() {
  const [partnerFilter, setPartnerFilter] = useState<string>("All");
  const [gatewayFilter, setGatewayFilter] = useState<string>("All");
  const [methodFilter, setMethodFilter] = useState<string>("All");
  const [dateRange, setDateRange] = useState<string>("All");

  const filteredData = useMemo(() => {
    let data = MOCK_DATA;
    if (partnerFilter !== "All") data = data.filter(d => d.partner === partnerFilter);
    if (gatewayFilter !== "All") data = data.filter(d => d.gateway === gatewayFilter);
    if (methodFilter !== "All") data = data.filter(d => d.paymentMethod === methodFilter);
    
    const now = new Date();
    if (dateRange === "7D") {
      const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      data = data.filter(d => new Date(d.date) >= past);
    } else if (dateRange === "30D") {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      data = data.filter(d => new Date(d.date) >= past);
    }

    return data;
  }, [partnerFilter, gatewayFilter, methodFilter, dateRange]);

  const metrics = useMemo(() => {
    let totalTransactions = filteredData.length;
    let totalGMV = 0;
    let erpRevenue = 0;
    let edvironNetRevenue = 0;
    let edvironGrossRevenue = 0;
    let pendingExposure = 0;
    const uniqueUsers = new Set<string>();

    filteredData.forEach(tx => {
      const txMetrics = computeTransactionMetrics(tx);
      totalGMV += tx.amount;
      if (tx.status === "SUCCESS") {
        erpRevenue += txMetrics.erpRevenue;
        edvironNetRevenue += txMetrics.edvironNetRevenue;
        edvironGrossRevenue += txMetrics.edvironGrossRevenue;
      }
      if (tx.status === "PENDING" || tx.captureStatus === "PENDING") {
        pendingExposure += tx.amount;
      }
      uniqueUsers.add(tx.studentName);
    });

    const frequency = uniqueUsers.size > 0 ? (totalTransactions / uniqueUsers.size).toFixed(2) : "0";

    return {
      totalTransactions,
      totalGMV,
      erpRevenue,
      edvironNetRevenue,
      edvironGrossRevenue,
      pendingExposure,
      uniqueUsers: uniqueUsers.size,
      frequency
    };
  }, [filteredData]);

  const exportToExcel = () => {
    const exportData = filteredData.map(tx => {
      const m = computeTransactionMetrics(tx);
      return {
        'Order ID': tx.orderId,
        'Date': tx.date,
        'Student Name': tx.studentName,
        'Amount': tx.amount,
        'Status': tx.status,
        'Gateway': tx.gateway,
        'Method': tx.paymentMethod,
        'Partner': tx.partner,
        'ERP Revenue': m.erpRevenue.toFixed(2),
        'Edviron Net': m.edvironNetRevenue.toFixed(2),
        'Edviron Gross': m.edvironGrossRevenue.toFixed(2)
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Analytics Report");
    XLSX.writeFile(wb, "Edviron_Revenue_Report.xlsx");
  };

  // Chart Data Preparations
  const timeSeriesData = useMemo(() => {
    const grouped = filteredData.reduce((acc, tx) => {
      if (!acc[tx.date]) acc[tx.date] = { date: tx.date, gmv: 0, revenue: 0 };
      acc[tx.date].gmv += tx.amount;
      if (tx.status === "SUCCESS") {
        acc[tx.date].revenue += computeTransactionMetrics(tx).edvironGrossRevenue;
      }
      return acc;
    }, {} as Record<string, any>);
    return Object.values(grouped).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredData]);

  const revenueSplitData = useMemo(() => [
    { name: 'ERP Revenue', value: metrics.erpRevenue },
    { name: 'Edviron Net', value: metrics.edvironNetRevenue },
  ], [metrics]);

  const gatewayData = useMemo(() => {
    const grouped = filteredData.reduce((acc, tx) => {
      if (!acc[tx.gateway]) acc[tx.gateway] = { name: tx.gateway, value: 0 };
      acc[tx.gateway].value += tx.amount;
      return acc;
    }, {} as Record<string, any>);
    return Object.values(grouped);
  }, [filteredData]);

  const methodData = useMemo(() => {
    const grouped = filteredData.reduce((acc, tx) => {
      if (!acc[tx.paymentMethod]) acc[tx.paymentMethod] = { name: tx.paymentMethod, value: 0 };
      acc[tx.paymentMethod].value += tx.amount;
      return acc;
    }, {} as Record<string, any>);
    return Object.values(grouped);
  }, [filteredData]);

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Revenue Analytics</h1>
            <p className="text-gray-500 mt-1">Real-time commission and settlement monitoring.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={exportToExcel} className="flex gap-2 items-center">
              <Download className="w-4 h-4" /> Export Excel
            </Button>
            
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[140px] bg-white border-gray-200">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Time</SelectItem>
                <SelectItem value="7D">Last 7 Days</SelectItem>
                <SelectItem value="30D">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={partnerFilter} onValueChange={setPartnerFilter}>
              <SelectTrigger className="w-[140px] bg-white border-gray-200">
                <SelectValue placeholder="Partner" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Partners</SelectItem>
                <SelectItem value="ERP A">ERP A</SelectItem>
                <SelectItem value="ERP B">ERP B</SelectItem>
                <SelectItem value="ERP C">ERP C</SelectItem>
              </SelectContent>
            </Select>

            <Select value={gatewayFilter} onValueChange={setGatewayFilter}>
              <SelectTrigger className="w-[140px] bg-white border-gray-200">
                <SelectValue placeholder="Gateway" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Gateways</SelectItem>
                <SelectItem value="Razorpay">Razorpay</SelectItem>
                <SelectItem value="PayU">PayU</SelectItem>
                <SelectItem value="Cashfree">Cashfree</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPITile 
            title="Total GMV" 
            value={formatCurrency(metrics.totalGMV)} 
            icon={<IndianRupee className="w-5 h-5 text-emerald-600" />} 
            trend="+12.5%" 
          />
          <KPITile 
            title="Edviron Gross Revenue" 
            value={formatCurrency(metrics.edvironGrossRevenue)} 
            icon={<Activity className="w-5 h-5 text-blue-600" />} 
            trend="+8.2%" 
          />
          <KPITile 
            title="ERP Revenue" 
            value={formatCurrency(metrics.erpRevenue)} 
            icon={<ArrowUpRight className="w-5 h-5 text-purple-600" />} 
            trend="+5.4%" 
          />
          <KPITile 
            title="Edviron Net Revenue" 
            value={formatCurrency(metrics.edvironNetRevenue)} 
            icon={<TrendingUp className="w-5 h-5 text-indigo-600" />} 
            trend="+14.1%" 
          />
          <KPITile 
            title="Pending Exposure" 
            value={formatCurrency(metrics.pendingExposure)} 
            icon={<AlertCircle className="w-5 h-5 text-amber-500" />} 
            subtitle="Risk Amount"
            destructive
          />
          <KPITile 
            title="Total Transactions" 
            value={metrics.totalTransactions.toLocaleString()} 
            icon={<CreditCard className="w-5 h-5 text-gray-600" />} 
          />
          <KPITile 
            title="Unique Users" 
            value={metrics.uniqueUsers.toLocaleString()} 
            icon={<Users className="w-5 h-5 text-blue-500" />} 
          />
          <KPITile 
            title="Payment Frequency" 
            value={`${metrics.frequency}x`} 
            icon={<RefreshCw className="w-5 h-5 text-teal-600" />} 
            subtitle="Avg. per user"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">GMV & Revenue Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeriesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorGmv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} tickFormatter={(v) => `₹${v/1000}k`} />
                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                    <RechartsTooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Area yAxisId="left" type="monotone" dataKey="gmv" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorGmv)" name="GMV" />
                    <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={false} name="Gross Revenue" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Revenue Split</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={revenueSplitData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {revenueSplitData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Gateway Contribution (GMV)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gatewayData} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} tickFormatter={(v) => `₹${v/1000}k`} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#374151', fontWeight: 500}} />
                    <RechartsTooltip 
                      cursor={{fill: '#f3f4f6'}}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={32} name="GMV" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Payment Methods</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={methodData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    labelLine={false}
                  >
                    {methodData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function KPITile({ 
  title, 
  value, 
  icon, 
  trend, 
  subtitle,
  destructive 
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode;
  trend?: string;
  subtitle?: string;
  destructive?: boolean;
}) {
  return (
    <Card className={`border-gray-100 shadow-sm overflow-hidden ${destructive ? 'bg-amber-50/30' : 'bg-white'}`}>
      <CardContent className="p-5">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <div className="flex items-baseline gap-2">
              <h3 className={`text-2xl font-bold tracking-tight ${destructive ? 'text-amber-700' : 'text-gray-900'}`}>{value}</h3>
              {trend && (
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                  {trend}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
          <div className={`p-2 rounded-lg ${destructive ? 'bg-amber-100' : 'bg-gray-50'}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
