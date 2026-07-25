import type { Metadata } from "next";
import { CommandCenterClient } from "@/components/command-center/command-center-client";
export const metadata: Metadata={title:"Navigasi"};
export default function NavigationPage(){return <CommandCenterClient navigationPage/>}
