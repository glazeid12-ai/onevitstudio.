"use client";
import {useEffect,useRef} from "react";
import markup from "../../lib/adminMarkup";
import {mountAdmin} from "../../lib/adminMount";
export default function Admin(){
 const mounted=useRef(false);
 useEffect(()=>{document.body.classList.add("admin-page");document.title="Admin — ONEVIT STUDIO";if(!mounted.current){mounted.current=true;mountAdmin()}return()=>document.body.classList.remove("admin-page")},[]);
 return <div className="admin-page" dangerouslySetInnerHTML={{__html:markup}}/>;
}
