"use client";

import { motion } from "motion/react";
import { ArrowUpRight, Search, Plus, Heart, Sparkles, Menu } from "lucide-react";

const pins = [
  { image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=700&q=85", title: "The art of getting dressed", tag: "STYLE NOTES", shape: "tall", rotate: "-2deg" },
  { image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=700&q=85", title: "A softer kind of morning", tag: "LITTLE THINGS", shape: "short", rotate: "2deg" },
  { image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=700&q=85", title: "Somewhere, not here", tag: "PLACES TO GO", shape: "medium", rotate: "1deg" },
  { image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=700&q=85", title: "Collected colours", tag: "MOOD STUDY", shape: "tall", rotate: "-1deg" },
  { image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=700&q=85", title: "Blue hour, always", tag: "FEELINGS", shape: "medium", rotate: "2deg" },
  { image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=700&q=85", title: "A place of your own", tag: "SPACES", shape: "short", rotate: "-2deg" },
];

export default function Home() {
  return (
    <main className="site-shell">
      <div className="dot-orbit dot-orbit-a" />
      <div className="dot-orbit dot-orbit-b" />
      <nav className="topbar">
        <a className="logo" href="#"><span className="logo-dot">v</span><span>visync<span className="logo-period">.</span></span></a>
        <div className="nav-center"><a href="#discover">Discover</a><a href="#boards">Your boards</a><a href="#visync">Visync</a></div>
        <div className="nav-right"><button className="icon-button" aria-label="Search"><Search size={17}/></button><a className="nav-start" href="#boards">Start collecting <ArrowUpRight size={15}/></a><button className="mobile-menu" aria-label="Menu"><Menu size={20}/></button></div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <motion.div className="eyebrow" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.5}}><span className="eyebrow-dot"/> YOUR IDEAS LOOK GOOD HERE</motion.div>
          <motion.h1 initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{duration:.7,delay:.08}}>A little bit<br/>of <em>everything</em><br/>you imagine.</motion.h1>
          <motion.p className="hero-description" initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.35}}>A visual home for the things you love, the places you dream about, and the versions of you still unfolding.</motion.p>
          <motion.div className="hero-cta-row" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:.45}}><a href="#discover" className="pill-button">Find your inspo <ArrowUpRight size={16}/></a><span className="tiny-note">SAVE A THOUGHT. MAKE A WORLD.</span></motion.div>
          <div className="hero-aside"><span className="scribble-star">✳</span><span>for your many<br/>tabs of becoming</span></div>
        </div>
        <div className="hero-collage">
          <div className="collage-label label-one">CURRENT<br/>OBSESSION <span>↘</span></div>
          <motion.div className="collage-photo photo-a" initial={{opacity:0,y:30,rotate:-7}} animate={{opacity:1,y:0,rotate:-4}} transition={{duration:.8,delay:.15}}><img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=700&q=85" alt="Fashion editorial inspiration"/><span className="photo-caption">a point of view</span></motion.div>
          <motion.div className="collage-photo photo-b" initial={{opacity:0,y:30,rotate:7}} animate={{opacity:1,y:0,rotate:4}} transition={{duration:.8,delay:.28}}><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=700&q=85" alt="Mountain landscape inspiration"/><span className="photo-caption">somewhere soon</span></motion.div>
          <motion.div className="collage-photo photo-c" initial={{opacity:0,y:30,rotate:-2}} animate={{opacity:1,y:0,rotate:-1}} transition={{duration:.8,delay:.4}}><img src="https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=700&q=85" alt="Flowers and colour inspiration"/><span className="photo-caption">little things</span></motion.div>
          <div className="collage-sticker">keep<br/>looking<br/>closer <span>♡</span></div>
          <div className="collage-dots"/>
        </div>
        <div className="hero-bottom"><span>01 / A SPACE TO COLLECT YOUR CURIOSITY</span><span>SCROLL A LITTLE ↓</span></div>
      </section>

      <section className="discover-section" id="discover">
        <div className="section-heading"><div><span className="section-kicker">THE GOOD STUFF STARTS HERE</span><h2>Follow the <em>feeling.</em></h2></div><a href="#boards" className="text-link">Explore the moodboard <ArrowUpRight size={15}/></a></div>
        <div className="filter-row"><span className="filter-active">For your eyes</span><span>Style</span><span>Spaces</span><span>Places</span><span>Little joys</span><span>Art & objects</span></div>
        <div className="pin-grid">
          {pins.map((pin,i)=><motion.article className={`pin-card ${pin.shape}`} key={pin.title} initial={{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.2}} transition={{duration:.5,delay:i*.06}}>
            <div className="pin-image"><img src={pin.image} alt={pin.title}/><button className="save-pin" aria-label={`Save ${pin.title}`}><Plus size={16}/></button><span className="pin-tag">{pin.tag}</span></div>
            <div className="pin-meta"><span>{pin.title}</span><Heart size={14}/></div>
          </motion.article>)}
        </div>
      </section>

      <section className="boards-section" id="boards">
        <div className="board-copy"><span className="section-kicker">YOUR SPACE, YOUR RULES</span><h2>Make a mess.<br/><em>Make it yours.</em></h2><p>Pin the references. Layer the little details. Put a feeling next to a photograph and see what happens. Your board doesn't have to make sense to anyone but you.</p><a className="pill-button dark" href="#visync">Make your first board <ArrowUpRight size={16}/></a></div>
        <div className="board-preview"><div className="board-paper"><span className="paper-label">A BOARD IN PROGRESS — 001</span><div className="paper-title">things I want<br/><i>to feel</i></div><img className="paper-img img-one" src="https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=500&q=85" alt="Forest inspiration"/><img className="paper-img img-two" src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=500&q=85" alt="Ocean inspiration"/><span className="paper-note">more slow days<br/>less almosts.</span><span className="paper-tape"/></div><div className="preview-dot-sticker">✳</div></div>
      </section>

      <section className="visync-section" id="visync"><div className="visync-dots"/><span className="section-kicker">AND THEN, THERE'S US</span><h2>Two worlds.<br/><em>One little overlap.</em></h2><p>Your board is yours. Until you decide to let someone in. Visync finds the interesting places where two people's inspirations meet.</p><a className="pill-button" href="#boards">Discover Visync <ArrowUpRight size={16}/></a><div className="overlap-graphic"><div className="overlap-circle circle-left">YOUR<br/>WORLD</div><div className="overlap-circle circle-right">THEIR<br/>WORLD</div><span className="overlap-heart">♡</span></div></section>

      <footer className="footer"><a className="logo" href="#"><span className="logo-dot">v</span><span>visync<span className="logo-period">.</span></span></a><span>PERSONAL VISIONS · SHARED POSSIBILITIES</span><span>MADE OF MANY LITTLE THINGS © 2026</span></footer>
    </main>
  );
}
