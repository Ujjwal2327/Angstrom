import Image from "next/image";

export default function Logo() {
  return <Image src="/logo.svg" alt="Angstrom" width={30} height={30} priority unoptimized className="shrink-0" />;
}
