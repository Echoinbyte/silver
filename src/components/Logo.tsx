import Image from "next/image";
import React from "react";
import SILVER_LOGO from "../../public/logo.svg";
import Link from "next/link";

function Logo() {
  return (
    <div className="flex items-center ">
      <Link href={"/"}>
        <Image
          src={SILVER_LOGO}
          alt="SILVER_LOGO"
          width={30}
          height={30}
          priority={false}
        />
      </Link>
    </div>
  );
}

export default Logo;
