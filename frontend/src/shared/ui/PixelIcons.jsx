// Kumpulan ikon pixel 16x16 bergaya retro agar selaras dengan font Pixelify Sans.
function PixelSvg({ children, className = 'size-5', ...props }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function LayoutDashboard(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 2h5v5H2V2zm1 1v3h3V3H3zm6-1h5v5H9V2zm1 1v3h3V3h-3zM2 9h5v5H2V9zm1 1v3h3v-3H3zm6-1h5v5H9V9zm1 1v3h3v-3h-3z" />
    </PixelSvg>
  );
}

export function ArrowLeftRight(props) {
  return (
    <PixelSvg {...props}>
      <path d="M9 2h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1H9V7H2V5h7V2z" />
      <path d="M7 14H5v-1H4v-1H3v-1H2V9h1V8h1V7h1V6h2v3h7v2H7v3z" />
    </PixelSvg>
  );
}

export function Tags(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 2h6v1h1v1h1v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1H9v1H8v-1H7v-1H6v-1H5v-1H4V9H3V8H2V2zm2 2v3h1v1h1v1h1v1h1v1h1v-1h1V9h1V8h-1V7H9V6H8V5H7V4H4zm1 1h2v2H5V5z" />
    </PixelSvg>
  );
}

export function Settings(props) {
  return (
    <PixelSvg {...props}>
      <path d="M7 1h2v2h1v1h2V3h1v1h1v1h-1v2h1v2h-2v1h-1v2h1v1h-1v1h-1v-1H9v1H7v-2H6v-1H4v1H3v-1H2v-1h1V9H2V7h2V6h1V4H4V3h1V2h1v1h1V1zm0 5v1H6v2h1v1h2V9h1V7H9V6H7z" />
    </PixelSvg>
  );
}

export function Plus(props) {
  return (
    <PixelSvg {...props}>
      <path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2z" />
    </PixelSvg>
  );
}

export function X(props) {
  return (
    <PixelSvg {...props}>
      <path d="M3 3h2v1h1v1h1v1h2V5h1V4h1V3h2v2h-1v1h-1v1h-1v2h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H7v1H6v1H5v1H3v-2h1v-1h1v-1h1V7H5V6H4V5H3V3z" />
    </PixelSvg>
  );
}

export function ArrowUpRight(props) {
  return (
    <PixelSvg {...props}>
      <path d="M5 3h8v8h-2V7h-1v1H9v1H8v1H7v1H6v1H5v1H3v-2h1v-1h1V9h1V8h1V7h1V6h1V5H5V3z" />
    </PixelSvg>
  );
}

export function ArrowDownLeft(props) {
  return (
    <PixelSvg {...props}>
      <path d="M11 3h2v2h-1v1h-1v1h-1v1H9v1H8v1H7v1h4v2H3V5h2v4h1V8h1V7h1V6h1V5h1V4h1V3z" />
    </PixelSvg>
  );
}

export function Eye(props) {
  return (
    <PixelSvg {...props}>
      <path d="M5 4h6v1h2v1h1v1h1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2V9H1V7h1V6h1V5h2V4zm0 2v1H3v2h2v1h6V9h2V7h-2V6H5zm2 1h2v2H7V7z" />
    </PixelSvg>
  );
}

export function EyeOff(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 2h2v1h1v1h6v1h2v1h1v1h1v2h-1v1h-1v1h-1v1h2v2h-2v-1h-1v-1H5v-1H3v-1H2V9H1V7h1V6h1V5H2V2zm2 5v2h2v1h3V9H8V8H7V7H4zm6 0v1h1v1h2V7h-3z" />
    </PixelSvg>
  );
}

export function Pencil(props) {
  return (
    <PixelSvg {...props}>
      <path d="M10 2h2v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v1H2v-4h1V9h1V8h1V7h1V6h1V5h1V4h1V3h1V2zm0 2v1H9v1H8v1H7v1H6v1H5v1H4v2h2v-1h1v-1h1V9h1V8h1V7h1V6h1V4h-2z" />
    </PixelSvg>
  );
}

export function Trash2(props) {
  return (
    <PixelSvg {...props}>
      <path d="M6 2h4v1h4v2H2V3h4V2zM3 6h10v8H3V6zm2 2v4h2V8H5zm4 0v4h2V8H9z" />
    </PixelSvg>
  );
}

export function Wallet(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 3h11v2h1v8H2V3zm2 2v6h8v-1H9V6h3V5H4zm7 2v2h2V7h-2z" />
    </PixelSvg>
  );
}

export function WalletCards(props) {
  return <Wallet {...props} />;
}

export function Search(props) {
  return (
    <PixelSvg {...props}>
      <path d="M5 2h4v1h2v2h1v4h-1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v1H5v-1H3V9H2V5h1V3h2V2zm0 2v1H4v4h1v1h4V9h1V5H9V4H5z" />
    </PixelSvg>
  );
}

export function Lock(props) {
  return (
    <PixelSvg {...props}>
      <path d="M6 2h4v1h1v4h2v7H3V7h2V3h1V2zm1 2v3h2V4H7zM5 9v3h6V9H5zm2 1h2v1H7v-1z" />
    </PixelSvg>
  );
}

export function LockKeyhole(props) {
  return <Lock {...props} />;
}

export function KeyRound(props) {
  return (
    <PixelSvg {...props}>
      <path d="M3 5h4v1h1v1h6v2h-2v2h-2V9H8v1H7v1H3v-1H2V6h1V5zm1 2v2h2V7H4z" />
    </PixelSvg>
  );
}

export function ShieldCheck(props) {
  return (
    <PixelSvg {...props}>
      <path d="M3 2h10v6h-1v2h-1v2h-1v1H9v1H7v-1H6v-1H5v-2H4V8H3V2zm2 2v4h1v2h1v1h2v-1h1V8h1V4H5zm5 1h1v2h-1v1H9v1H8v1H7V9H6V8H5V7h2v1h1V7h1V6h1V5z" />
    </PixelSvg>
  );
}

export function ShieldOff(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 2h2v1h1v1h8v4h-1v2h-1v1h2v2h-2v-1H9v1H7v-1H6v-1H5v-2H4V8H3V4H2V2zm3 4v2h1v2h1v1h2v-1h1V9H8V8H7V7H6V6H5z" />
    </PixelSvg>
  );
}

export function TriangleAlert(props) {
  return (
    <PixelSvg {...props}>
      <path d="M7 2h2v2h1v2h1v2h1v2h1v2h1v2H2v-2h1v-2h1V8h1V6h1V4h1V2zm0 4v4h2V6H7zm0 5v2h2v-2H7z" />
    </PixelSvg>
  );
}

export function CircleAlert(props) {
  return (
    <PixelSvg {...props}>
      <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2zm0 2v1H4v6h1v1h6v-1h1V5h-1V4H5zm2 1h2v4H7V5zm0 5h2v2H7v-2z" />
    </PixelSvg>
  );
}

export function CircleCheck(props) {
  return (
    <PixelSvg {...props}>
      <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2zm0 2v1H4v6h1v1h6v-1h1V5h-1V4H5zm5 2h1v2h-1v1H9v1H8v1H7v-1H6V9H5V8h2v1h1V8h1V7h1V6z" />
    </PixelSvg>
  );
}

export function Inbox(props) {
  return (
    <PixelSvg {...props}>
      <path d="M3 3h10v2h1v8H2V5h1V3zm1 2v3h2v1h4V8h2V5H4zm0 5v1h8v-1h-2v1H6v-1H4z" />
    </PixelSvg>
  );
}

export function LoaderCircle(props) {
  return (
    <PixelSvg {...props}>
      <path d="M7 2h2v2H7V2zm4 1h2v2h-2V3zm1 4h2v2h-2V7zm-1 4h2v2h-2v-2zm-4 1h2v2H7v-2zm-4-1h2v2H3v-2zM2 7h2v2H2V7zm1-4h2v2H3V3z" />
    </PixelSvg>
  );
}

export function RotateCw(props) {
  return (
    <PixelSvg {...props}>
      <path d="M6 2h4v1h2v1h1V2h2v5h-5V5h2V4H6v1H4v6h2v1h4v-1h2v2h-2v1H6v-1H4v-1H3v-1H2V5h1V4h1V3h2V2z" />
    </PixelSvg>
  );
}

export function Save(props) {
  return (
    <PixelSvg {...props}>
      <path d="M2 2h10v1h1v1h1v10H2V2zm2 2v3h6V4H4zm4 1h1v1H8V5zM4 9v3h8V9H4z" />
    </PixelSvg>
  );
}

export function History(props) {
  return (
    <PixelSvg {...props}>
      <path d="M6 2h5v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2h2v1h6v-1h1V5h-1V4H6v1H5v1h2v2H2V3h2v2h1V3h1V2zm2 3h2v3h2v2H8V5z" />
    </PixelSvg>
  );
}
