import Image from 'next/image';
import Link from 'next/link';
import logo from '@/assets/logo.svg';
import { site } from '@/lib/data';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-1.5 text-black no-underline ${className}`}>
      <Image src={logo} alt="" width={50} height={32} priority className="h-8 w-[3.125rem]" />
      <span className="font-brand text-[2.125rem] leading-none font-bold">{site.name}</span>
    </Link>
  );
}
