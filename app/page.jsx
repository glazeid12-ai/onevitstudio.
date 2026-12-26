"use client";
import {useEffect,useRef} from "react";
import markup from "../lib/indexMarkup";
import {mountPublic} from "../lib/publicMount";
export default function Portfolio(){
 const mounted=useRef(false);
 useEffect(()=>{if(!mounted.current){mounted.current=true;mountPublic()}},[]);
 return <div dangerouslySetInnerHTML={{__html:markup}}/>;
}
