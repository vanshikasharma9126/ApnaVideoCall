
import React from "react";
import { useNavigate } from "react-router-dom";

import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import KeyRoundedIcon from "@mui/icons-material/KeyRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";

import "../styles/landing.css";

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="apnaLanding">

            {/* NAVBAR */}
            <header className="landingNavbar">

                <div
                    className="landingBrand"
                    onClick={() => navigate("/")}
                >
                    <img
                        src="/apna-favicon.png"
                        alt="ApnaVideoCall logo"
                    />

                    <div>
                        <h2>ApnaVideoCall<span>.</span></h2>
                        <p>CONNECT WITHOUT DISTANCE</p>
                    </div>
                </div>

                <nav className="landingNavLinks">

                    <button
                        className="landingGuest"
                        onClick={() => navigate("/aljk23")}
                    >
                        Join as Guest
                    </button>

                    <button
                        className="landingRegister"
                        onClick={() => navigate("/auth")}
                    >
                        Register
                    </button>

                    <button
                        className="landingLogin"
                        onClick={() => navigate("/auth")}
                    >
                        Login
                    </button>

                </nav>

            </header>

            {/* MAIN CONTENT */}
            <main className="landingMain">

                {/* HERO SECTION */}
                <section className="landingHero">

                    <div className="landingHeroContent">

                        <div className="landingTag">
                            <span></span>
                            A BETTER WAY TO CONNECT
                        </div>

                        <h1>
                            Connect with your
                            <br />
                            loved ones.
                            <br />
                            <span>Anywhere, anytime.</span>
                        </h1>

                        <p className="landingDescription">
                            Distance shouldn't keep people apart.
                            Connect with friends, family and teammates
                            through simple, seamless video conversations
                            with ApnaVideoCall.
                        </p>

                        <div className="landingActions">

                            <button
                                className="landingGetStarted"
                                onClick={() => navigate("/auth")}
                            >
                                Get Started
                                <ArrowForwardRoundedIcon />
                            </button>

                            <span>
                                Simple. Personal. Connected.
                            </span>

                        </div>

                        <div className="landingTrust">

                            <div className="landingTrustIcon">
                                <VideocamRoundedIcon />
                            </div>

                            <p>
                                Clear video calls.
                                <strong> Meaningful connections.</strong>
                            </p>

                        </div>

                    </div>

                    {/* HERO IMAGE */}
                    <div className="landingHeroVisual">

                        <div className="landingVisualCircle landingCircleOne"></div>
                        <div className="landingVisualCircle landingCircleTwo"></div>

                        <div className="landingImageFrame">
                            <img
                                src="/mobile.png"
                                alt="People connecting through ApnaVideoCall"
                            />
                        </div>

                        <div className="landingFloatingCard">

                            <span className="landingOnlineDot"></span>

                            <div>
                                <strong>Stay connected</strong>
                                <p>Bring everyone closer.</p>
                            </div>

                        </div>

                    </div>

                </section>

                {/* FEATURE CARDS */}
                <section className="landingFeatureStrip">

                    <div className="landingFeature">

                        <div className="landingFeatureIcon purpleIcon">
                            <VideocamRoundedIcon />
                        </div>

                        <div>
                            <h3>HD Video Calling</h3>
                            <p>See every smile clearly.</p>
                        </div>

                    </div>

                    <div className="landingFeature">

                        <div className="landingFeatureIcon blueIcon">
                            <KeyRoundedIcon />
                        </div>

                        <div>
                            <h3>Easy to Connect</h3>
                            <p>Join using a meeting code.</p>
                        </div>

                    </div>

                    <div className="landingFeature">

                        <div className="landingFeatureIcon coralIcon">
                            <GroupsRoundedIcon />
                        </div>

                        <div>
                            <h3>Stay Together</h3>
                            <p>Connect from anywhere.</p>
                        </div>

                    </div>

                </section>

                {/* FOOTER */}
                <footer className="landingFooter">

                    <p>
                        © {new Date().getFullYear()} ApnaVideoCall
                    </p>

                    <p>
                        Made for meaningful connections.
                    </p>

                </footer>

            </main>

        </div>
    );
}
