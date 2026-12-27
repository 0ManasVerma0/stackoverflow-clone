"use client";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/router";
import React from "react";

const Layout = ({Children}) => {
    const {session} = useAuthStore();
    const router = useRouter();

    React.useEffect(() => {
        if(session){
            router.push("/")
        }
    },[session, router])

    if(session){
        return null;
    }

    return (
        <div className="">
            <div className="">{Children}</div>
        </div>
    )

}

export default Layout;