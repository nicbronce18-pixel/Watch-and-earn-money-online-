interface CoinIconProps {
  size?: number;
  className?: string;
}

const COIN_ICON_SRC =
  '/assets/aistudio/Pound_Vectors_-_Download_Free_High-Quality_Vectors___Magnific__formerly_Freepik__acbe1664.jpeg';

export function CoinIcon({ size = 20, className = '' }: CoinIconProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${className}`}
    >
      <img
        src={COIN_ICON_SRC}
        alt=""
        draggable={false}
        className="w-full h-full object-cover object-center scale-[1.54] pointer-events-none"
      />
    </span>
  );
}
