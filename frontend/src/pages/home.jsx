
import React, { useContext, useEffect, useState } from "react";
import withAuth from "../utils/withAuth";
import { useNavigate } from "react-router-dom";

import {
    Button,
    IconButton,
    TextField,
    Tooltip
} from "@mui/material";

import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import VideoCallRoundedIcon from "@mui/icons-material/VideoCallRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import MicRoundedIcon from "@mui/icons-material/MicRounded";
import PresentToAllRoundedIcon from "@mui/icons-material/PresentToAllRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import { AuthContext } from "../contexts/AuthContext";
import "../styles/home.css";

function HomeComponent() {
    const navigate = useNavigate();

    const [meetingCode, setMeetingCode] = useState("");
    const [joining, setJoining] = useState(false);
    const [meetings, setMeetings] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);

    const { addToUserHistory, getHistoryOfUser } = useContext(AuthContext);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const history = await getHistoryOfUser();
                setMeetings(Array.isArray(history) ? history : []);
            } catch (error) {
                console.error("Unable to load meeting history:", error);
                setMeetings([]);
            } finally {
                setHistoryLoading(false);
            }
        };

        fetchHistory();
    }, []);

    const handleJoinVideoCall = async (event) => {
        event.preventDefault();

        const code = meetingCode.trim();

        if (!code || joining) return;

        setJoining(true);

        // Save the meeting in history.
        // Continue even if saving history fails.
        try {
            await addToUserHistory(code);
        } catch (error) {
            console.error("Unable to save meeting history:", error);
        }

        // Navigate to the meeting using the entered code.
        navigate(`/${encodeURIComponent(code)}`);
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
    };

    const formatDate = (dateString) => {
        if (!dateString) return "Date unavailable";

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const recentMeetings = [...meetings]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 3);

    return (
        <div className="apnaHome">

            {/* NAVBAR */}
            <header className="apnaNavbar">
                <div
                    className="apnaBrand"
                    onClick={() => navigate("/home")}
                >
                    <img
                        src="/apna-favicon.png"
                        alt="ApnaVideoCall"
                        className="apnaBrandLogo"
                    />

                    <div className="apnaBrandText">
                        <h2>ApnaVideoCall<span>.</span></h2>
                        <p>CONNECT WITHOUT DISTANCE</p>
                    </div>
                </div>

                <nav className="apnaNavActions">
                    <Button
                        className="apnaHistoryButton"
                        startIcon={<HistoryRoundedIcon />}
                        onClick={() => navigate("/history")}
                    >
                        History
                    </Button>

                    <div className="apnaNavDivider"></div>

                    <Tooltip title="Logout">
                        <IconButton
                            className="apnaLogoutButton"
                            onClick={handleLogout}
                            aria-label="Logout"
                        >
                            <LogoutRoundedIcon />
                        </IconButton>
                    </Tooltip>
                </nav>
            </header>

            <main className="dashboardMain">

                {/* WELCOME SECTION */}
                <section className="dashboardWelcome">
                    <div>
                        <span className="dashboardEyebrow">
                            YOUR PERSONAL SPACE
                        </span>

                        <h1>Welcome back!</h1>

                        <p>
                            Ready to connect? Start a conversation or
                            join someone using their meeting code.
                        </p>
                    </div>

                    <div className="dashboardWelcomeIcon">
                        <GroupsRoundedIcon />
                    </div>
                </section>

                {/* START OR JOIN MEETING */}
                <section className="dashboardTopGrid">

                    <div className="dashboardJoinCard">

                        <div className="dashboardCardHeading">
                            <div className="dashboardJoinIcon">
                                <VideoCallRoundedIcon />
                            </div>

                            <div>
                                <span className="dashboardEyebrow">
                                    LET'S GET TOGETHER
                                </span>

                                <h2>Start or join a meeting</h2>

                                <p>
                                    Create a meeting code or enter an existing one.
                                </p>
                            </div>
                        </div>

                        <form
                            className="dashboardJoinForm"
                            onSubmit={handleJoinVideoCall}
                        >
                            <TextField
                                fullWidth
                                value={meetingCode}
                                onChange={(event) =>
                                    setMeetingCode(event.target.value)
                                }
                                placeholder="Create or enter a meeting code"
                                variant="outlined"
                                autoComplete="off"
                                aria-label="Meeting code"
                                className="dashboardMeetingInput"
                            />

                            <Button
                                type="submit"
                                variant="contained"
                                disabled={!meetingCode.trim() || joining}
                                endIcon={<ArrowForwardRoundedIcon />}
                                className="dashboardJoinButton"
                            >
                                {joining
                                    ? "Connecting..."
                                    : "Start / Join Meeting"}
                            </Button>
                        </form>

                        <div className="dashboardJoinHint">
                            <span className="dashboardHintDot"></span>
                            Choose a meeting code and share it with others
                            to invite them.
                        </div>
                    </div>

                    {/* SIDE INFORMATION CARD */}
                    <div className="dashboardSideCard">
                        <div className="dashboardSideIcon">
                            <VideocamRoundedIcon />
                        </div>

                        <span className="dashboardEyebrow">
                            SIMPLE. PERSONAL. CONNECTED.
                        </span>

                        <h3>Bring everyone a little closer.</h3>

                        <p>
                            Enjoy face-to-face conversations with friends,
                            family and teammates, wherever they are.
                        </p>

                        <button
                            className="dashboardTextLink"
                            onClick={() => navigate("/history")}
                        >
                            View your activity
                            <KeyboardArrowRightRoundedIcon />
                        </button>
                    </div>

                </section>

                {/* RECENT MEETINGS */}
                <section className="dashboardRecentSection">

                    <div className="dashboardSectionHeading">
                        <div>
                            <span className="dashboardEyebrow">
                                YOUR ACTIVITY
                            </span>

                            <h2>Recent meetings</h2>
                        </div>

                        <Button
                            className="dashboardViewAll"
                            endIcon={<ArrowForwardRoundedIcon />}
                            onClick={() => navigate("/history")}
                        >
                            View all
                        </Button>
                    </div>

                    <div className="dashboardRecentCard">

                        {historyLoading ? (
                            <div className="dashboardEmptyState">
                                <RefreshRoundedIcon className="dashboardLoadingIcon" />
                                <p>Loading your recent meetings...</p>
                            </div>
                        ) : recentMeetings.length > 0 ? (

                            recentMeetings.map((meeting, index) => (
                                <div
                                    className="dashboardMeetingRow"
                                    key={
                                        meeting._id ||
                                        `${meeting.meetingCode}-${meeting.date}-${index}`
                                    }
                                >
                                    <div className="dashboardMeetingIcon">
                                        <VideoCallRoundedIcon />
                                    </div>

                                    <div className="dashboardMeetingDetails">
                                        <h3>{meeting.meetingCode}</h3>

                                        <p>
                                            <AccessTimeRoundedIcon />
                                            {formatDate(meeting.date)}
                                        </p>
                                    </div>

                                    <Button
                                        className="dashboardRejoinButton"
                                        onClick={() =>
                                            navigate(
                                                `/${encodeURIComponent(meeting.meetingCode)}`
                                            )
                                        }
                                    >
                                        Rejoin
                                        <KeyboardArrowRightRoundedIcon />
                                    </Button>
                                </div>
                            ))

                        ) : (

                            <div className="dashboardEmptyState">
                                <div className="dashboardEmptyIcon">
                                    <HistoryRoundedIcon />
                                </div>

                                <h3>No meetings yet</h3>

                                <p>
                                    Your recent meetings will appear here
                                    once you join a conversation.
                                </p>
                            </div>

                        )}

                    </div>
                </section>

                {/* FEATURES */}
                <section className="dashboardFeaturesSection">

                    <div className="dashboardSectionHeading">
                        <div>
                            <span className="dashboardEyebrow">
                                MADE FOR BETTER CONVERSATIONS
                            </span>

                            <h2>Everything you need to connect</h2>
                        </div>
                    </div>

                    <div className="dashboardFeatures">

                        <div className="dashboardFeatureCard">
                            <div className="dashboardFeatureIcon featurePurple">
                                <VideoCallRoundedIcon />
                            </div>

                            <div>
                                <h3>Video calling</h3>
                                <p>See the people you're talking to.</p>
                            </div>
                        </div>

                        <div className="dashboardFeatureCard">
                            <div className="dashboardFeatureIcon featureOrange">
                                <MicRoundedIcon />
                            </div>

                            <div>
                                <h3>Clear audio</h3>
                                <p>Talk and listen in real time.</p>
                            </div>
                        </div>

                        <div className="dashboardFeatureCard">
                            <div className="dashboardFeatureIcon featureBlue">
                                <PresentToAllRoundedIcon />
                            </div>

                            <div>
                                <h3>Screen sharing</h3>
                                <p>Share ideas and work together.</p>
                            </div>
                        </div>

                    </div>
                </section>

                {/* FOOTER */}
                <footer className="dashboardFooter">
                    <p>
                        © {new Date().getFullYear()} ApnaVideoCall
                    </p>

                    <p>Made for meaningful connections.</p>
                </footer>

            </main>
        </div>
    );
}

export default withAuth(HomeComponent);
