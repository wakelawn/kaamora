// Nav configuration — icon names (strings) so layouts can pass configs from
// Server Components into the client shell; the shell maps names to components.
export type NavItem = { href: string; label: string; icon: string };

export const CUSTOMER_NAV: NavItem[] = [
  { href: "/customer", label: "Overview", icon: "LayoutDashboard" },
  { href: "/customer/services", label: "Find Services", icon: "Compass" },
  { href: "/customer/ai", label: "AI Fix Assistant", icon: "Sparkles" },
  { href: "/customer/fixnow", label: "FixNow", icon: "Zap" },
  { href: "/customer/bookings", label: "My Bookings", icon: "CalendarCheck2" },
  { href: "/customer/community", label: "Community Fix", icon: "Users2" },
  { href: "/customer/saved", label: "Saved Professionals", icon: "Heart" },
  { href: "/customer/payments", label: "Payments", icon: "Wallet" },
  { href: "/customer/support", label: "Support", icon: "LifeBuoy" },
  { href: "/customer/settings", label: "Settings", icon: "Settings" },
];

export const PROFESSIONAL_NAV: NavItem[] = [
  { href: "/professional", label: "Overview", icon: "LayoutDashboard" },
  { href: "/professional/jobs", label: "Available Jobs", icon: "Briefcase" },
  { href: "/professional/my-jobs", label: "My Jobs", icon: "FolderOpen" },
  { href: "/professional/urgent", label: "Urgent Requests", icon: "Siren" },
  { href: "/professional/community", label: "Community Jobs", icon: "Network" },
  { href: "/professional/quotations", label: "Quotations", icon: "FileText" },
  { href: "/professional/earnings", label: "Earnings", icon: "Coins" },
  { href: "/professional/calendar", label: "Calendar", icon: "CalendarRange" },
  { href: "/professional/passport", label: "Digital Passport", icon: "IdCard" },
  { href: "/professional/reviews", label: "Reviews", icon: "Star" },
  { href: "/professional/settings", label: "Settings", icon: "Cog" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/admin/customers", label: "Customers", icon: "Users" },
  { href: "/admin/professionals", label: "Professionals", icon: "Wrench" },
  { href: "/admin/verifications", label: "Verifications", icon: "ShieldCheck" },
  { href: "/admin/bookings", label: "Bookings", icon: "ListChecks" },
  { href: "/admin/community", label: "Community Fix", icon: "Network" },
  { href: "/admin/urgent", label: "Urgent Requests", icon: "Siren" },
  { href: "/admin/categories", label: "Service Categories", icon: "Compass" },
  { href: "/admin/analytics", label: "City Analytics", icon: "BarChart3" },
  { href: "/admin/payments", label: "Payments", icon: "CreditCard" },
  { href: "/admin/disputes", label: "Disputes", icon: "Scale" },
  { href: "/admin/notifications", label: "Notifications", icon: "Bell" },
  { href: "/admin/cities", label: "Cities", icon: "MapPinned" },
  { href: "/admin/settings", label: "Settings", icon: "Cog" },
];

export const MOBILE_BOTTOM_NAV: NavItem[] = [
  { href: "/customer", label: "Home", icon: "LayoutDashboard" },
  { href: "/customer/services", label: "Services", icon: "Compass" },
  { href: "/customer/bookings", label: "Bookings", icon: "CalendarCheck2" },
  { href: "/customer/community", label: "Community", icon: "Users2" },
  { href: "/customer/settings", label: "Profile", icon: "Settings" },
];
