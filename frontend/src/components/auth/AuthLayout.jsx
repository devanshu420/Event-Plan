import { Link } from 'react-router-dom';
import { MEDIA } from '../../data/media';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-5 relative bg-[#171717] overflow-hidden">
        <img
          src={MEDIA.heroWedding}
          alt="Indore heritage wedding courtyard styled by Utsava"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/90 via-[#171717]/35 to-[#171717]/20" />
        <div className="absolute inset-0 p-10 xl:p-12 flex flex-col justify-between text-[#FFFFFF]">
          <Link to="/" className="font-serif text-2xl font-medium tracking-tight">
            Utsava
          </Link>
          <div className="max-w-md">
            <p className="text-xs text-[#C4A477] mb-3">
              Indore Managed Celebrations
            </p>
            <h2 className="font-serif text-3xl leading-snug font-medium">
              One dedicated planning team from your first moodboard to the final toast.
            </h2>
            <p className="mt-3 text-sm text-[#FFFFFF]/75 leading-relaxed">
              Save celebration inspiration, submit event briefs, and track customised proposals inside your account.
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
        <div className="w-full max-w-md">
          <div className="mb-7">
            <h1 className="font-serif text-3xl sm:text-[2rem] font-medium text-[#171717] leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm text-[#77716A] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 sm:p-7">
            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-[#77716A]">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
