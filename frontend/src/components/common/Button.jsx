import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-[#171717] text-[#FFFFFF] hover:bg-[#2b2b2b] border border-[#171717]',
  secondary:
    'bg-[#FFFFFF] text-[#171717] hover:bg-[#F7F3EC] border border-[#E9E2D8]',
  champagne:
    'bg-[#C4A477] text-[#171717] hover:bg-[#b89566] border border-[#C4A477]',
  ghost:
    'bg-transparent text-[#171717] hover:bg-[#E9E2D8]/50 border border-transparent',
  light:
    'bg-[#FFFFFF] text-[#171717] hover:bg-[#F7F3EC] border border-[#FFFFFF]',
  lightOutline:
    'bg-[#171717]/35 text-[#FFFFFF] hover:bg-[#171717]/55 border border-[#FFFFFF]/60 backdrop-blur-xs',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs min-h-[38px]',
  md: 'px-5 py-2.5 text-sm min-h-[44px]',
  lg: 'px-7 py-3.5 text-sm min-h-[48px]',
};

export default function Button({
  children,
  to,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...rest
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium tracking-tight rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A477] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const classes = `${base} ${VARIANTS[variant] || VARIANTS.primary} ${
    SIZES[size] || SIZES.md
  } ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={classes}
      {...rest}
    >
      {children}
    </button>
  );
}
