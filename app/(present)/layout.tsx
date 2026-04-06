export default function PresentLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="dark">{children}</div>;
}
