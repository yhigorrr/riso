"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import Splash from "./splash";
const Studio = dynamic(() => import("./studio"), { ssr: false });
export default function StudioLoader() {
    const [step, setStep] = useState(0);
    return (
        <>
            <Studio onLoadStep={setStep} />
            <Splash step={step} />
        </>
    );
}
