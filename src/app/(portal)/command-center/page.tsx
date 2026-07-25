import type { Metadata } from "next";
import { CommandCenterClient } from "@/components/command-center/command-center-client";
export const metadata: Metadata={title:"Command Center"};
export default function CommandCenterPage(){return <CommandCenterClient/>}
