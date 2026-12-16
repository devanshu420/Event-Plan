import Button from '../components/common/Button';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-5 py-24 text-center">
      <p className="text-xs font-medium text-[#77716A]">404</p>
      <h1 className="mt-2 font-serif text-4xl font-medium text-[#171717]">
        We could not find that page.
      </h1>
      <p className="mt-3 text-sm text-[#77716A] leading-relaxed">
        The celebration page or link you followed may have moved. Explore our curated Indore event inspiration instead.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Button to="/" variant="primary">
          Back to Home
        </Button>
        <Button to="/explore" variant="secondary">
          Explore Events
        </Button>
      </div>
    </div>
  );
}
