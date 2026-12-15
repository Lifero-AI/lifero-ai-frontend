import logo from '../assets/liferoai-256.png';

export default function Logo({ size = 40, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <img src={logo} width={size} height={size} alt={withName ? '' : 'Lifero AI'} className="shrink-0" />
      {withName ? 
            <span className="text-xl font-semibold tracking-tight">Lifero <span className="text-[#D6B56D]">AI</span></span> : null}
    </span>
  );
}
