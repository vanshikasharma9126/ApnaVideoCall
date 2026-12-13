
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";

import { Badge, IconButton, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions } from "@mui/material";

import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShareIcon from "@mui/icons-material/StopScreenShare";
import ChatIcon from "@mui/icons-material/Chat";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";

import styles from "../styles/videoComponent.module.css";
import server from "../environment";

const server_url = server;

const peerConfigConnections = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
    ]
};

export default function VideoMeetComponent() {

    const navigate = useNavigate();

    const socketRef = useRef(null);
    const socketIdRef = useRef(null);

    const localVideoref = useRef(null);
    const videoRef = useRef([]);

    const connectionsRef = useRef({});
    const pendingIceCandidatesRef = useRef({});

    const cameraStreamRef = useRef(null);
    const displayStreamRef = useRef(null);

    const [videoAvailable, setVideoAvailable] = useState(false);
    const [audioAvailable, setAudioAvailable] = useState(false);

    const [video, setVideo] = useState(false);
    const [audio, setAudio] = useState(false);

    const [screen, setScreen] = useState(false);
    const [screenAvailable, setScreenAvailable] = useState(false);

    const [showModal, setModal] = useState(true);
    const [showInviteModal, setShowInviteModal] = useState(false);

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [newMessages, setNewMessages] = useState(0);

    const [askForUsername, setAskForUsername] = useState(true);
    const [username, setUsername] = useState("");

    const [videos, setVideos] = useState([]);

    // CAMERA AND MICROPHONE PERMISSIONS

    useEffect(() => {

        let mounted = true;

        const getPermissions = async () => {

            try {

                const results = await Promise.allSettled([
                    navigator.mediaDevices.getUserMedia({ video: true }),
                    navigator.mediaDevices.getUserMedia({ audio: true })
                ]);

                if (!mounted) {
                    results.forEach(result => {
                        if (result.status === "fulfilled") {
                            result.value.getTracks().forEach(track => track.stop());
                        }
                    });
                    return;
                }

                const tracks = [];

                if (results[0].status === "fulfilled") {
                    tracks.push(...results[0].value.getVideoTracks());
                    setVideoAvailable(true);
                    setVideo(true);
                } else {
                    console.error("Camera permission:", results[0].reason);
                }

                if (results[1].status === "fulfilled") {
                    tracks.push(...results[1].value.getAudioTracks());
                    setAudioAvailable(true);
                    setAudio(true);
                } else {
                    console.error("Microphone permission:", results[1].reason);
                }

                const stream = new MediaStream(tracks);

                cameraStreamRef.current = stream;
                window.localStream = stream;

            } catch (error) {
                console.error("Permission error:", error);
            }

        };

        getPermissions();

        return () => {
            mounted = false;
        };

    }, []);

    // REATTACH LOCAL VIDEO AFTER REACT RENDERS

    useEffect(() => {

        const videoElement = localVideoref.current;

        const activeStream =
            displayStreamRef.current || cameraStreamRef.current;

        if (!videoElement || !activeStream) return;

        videoElement.srcObject = activeStream;
        videoElement.muted = true;
        videoElement.playsInline = true;

        videoElement.play().catch(error => {
            console.error("Local video playback error:", error);
        });

    }, [askForUsername, screen, videoAvailable]);

    useEffect(() => {

        setScreenAvailable(
            Boolean(navigator.mediaDevices?.getDisplayMedia)
        );

    }, []);

    // ADD LOCAL TRACKS TO PEER CONNECTION

    const addLocalStreamToConnection = (connection) => {

        const cameraStream = cameraStreamRef.current;
        const displayStream = displayStreamRef.current;

        const activeStream = displayStream || cameraStream;

        if (!activeStream) return;

        const videoTrack = activeStream.getVideoTracks()[0];
        const audioTrack = cameraStream?.getAudioTracks()[0];

        [videoTrack, audioTrack].filter(Boolean).forEach(track => {

            const existingSender = connection.getSenders().find(
                sender => sender.track?.kind === track.kind
            );

            if (!existingSender) {
                connection.addTrack(track, activeStream);
            } else if (existingSender.track?.id !== track.id) {
                existingSender.replaceTrack(track).catch(console.error);
            }

        });

    };

    // CREATE WEBRTC PEER CONNECTION

    const createPeerConnection = (peerId) => {

        if (
            !peerId ||
            peerId === socketIdRef.current
        ) {
            return null;
        }

        if (connectionsRef.current[peerId]) {
            return connectionsRef.current[peerId];
        }

        console.log("Creating peer connection:", peerId);

        const connection = new RTCPeerConnection(peerConfigConnections);

        connectionsRef.current[peerId] = connection;

        pendingIceCandidatesRef.current[peerId] = [];

        connection.onicecandidate = (event) => {

            if (event.candidate && socketRef.current?.connected) {

                socketRef.current.emit(
                    "signal",
                    peerId,
                    JSON.stringify({
                        ice: event.candidate
                    })
                );

            }

        };

        connection.ontrack = (event) => {

            console.log("Remote track received from:", peerId);

            const incomingStream =
                event.streams?.[0] || new MediaStream([event.track]);

            setVideos(previousVideos => {

                const existingIndex = previousVideos.findIndex(
                    item => item.socketId === peerId
                );

                let updatedVideos;

                if (existingIndex !== -1) {

                    updatedVideos = previousVideos.map(item =>
                        item.socketId === peerId
                            ? { ...item, stream: incomingStream }
                            : item
                    );

                } else {

                    updatedVideos = [
                        ...previousVideos,
                        {
                            socketId: peerId,
                            stream: incomingStream
                        }
                    ];

                }

                videoRef.current = updatedVideos;

                return updatedVideos;

            });

        };

        connection.onconnectionstatechange = () => {

            console.log(
                "Connection state:",
                peerId,
                connection.connectionState
            );

            if (
                connection.connectionState === "failed" ||
                connection.connectionState === "closed"
            ) {

                setVideos(previousVideos => {

                    const updatedVideos = previousVideos.filter(
                        item => item.socketId !== peerId
                    );

                    videoRef.current = updatedVideos;

                    return updatedVideos;

                });

            }

        };

        connection.oniceconnectionstatechange = () => {

            console.log(
                "ICE connection state:",
                peerId,
                connection.iceConnectionState
            );

        };

        addLocalStreamToConnection(connection);

        return connection;

    };

    // CREATE AND SEND OFFER

    const createOffer = async (peerId) => {

        const connection = connectionsRef.current[peerId];

        if (!connection || connection.signalingState !== "stable") {
            return;
        }

        try {

            console.log("Creating offer for:", peerId);

            const offer = await connection.createOffer();

            await connection.setLocalDescription(offer);

            socketRef.current.emit(
                "signal",
                peerId,
                JSON.stringify({
                    sdp: connection.localDescription
                })
            );

        } catch (error) {

            console.error("Offer creation error:", error);

        }

    };

    // PROCESS QUEUED ICE CANDIDATES

    const processPendingIceCandidates = async (peerId, connection) => {

        const candidates = pendingIceCandidatesRef.current[peerId] || [];

        for (const candidate of candidates) {

            try {

                await connection.addIceCandidate(
                    new RTCIceCandidate(candidate)
                );

            } catch (error) {

                console.error("Queued ICE candidate error:", error);

            }

        }

        pendingIceCandidatesRef.current[peerId] = [];

    };

    // RECEIVE WEBRTC SIGNALS

    const gotMessageFromServer = async (fromId, message) => {

        try {

            if (fromId === socketIdRef.current) return;

            const signal = JSON.parse(message);

            const connection =
                connectionsRef.current[fromId] ||
                createPeerConnection(fromId);

            if (!connection) return;

            if (signal.sdp) {

                console.log("Received SDP:", signal.sdp.type, fromId);

                await connection.setRemoteDescription(
                    new RTCSessionDescription(signal.sdp)
                );

                await processPendingIceCandidates(fromId, connection);

                if (signal.sdp.type === "offer") {

                    const answer = await connection.createAnswer();

                    await connection.setLocalDescription(answer);

                    socketRef.current.emit(
                        "signal",
                        fromId,
                        JSON.stringify({
                            sdp: connection.localDescription
                        })
                    );

                    console.log("Answer sent to:", fromId);

                }

            }

            if (signal.ice) {

                if (!connection.remoteDescription) {

                    if (!pendingIceCandidatesRef.current[fromId]) {
                        pendingIceCandidatesRef.current[fromId] = [];
                    }

                    pendingIceCandidatesRef.current[fromId].push(signal.ice);

                } else {

                    await connection.addIceCandidate(
                        new RTCIceCandidate(signal.ice)
                    );

                }

            }

        } catch (error) {

            console.error("WebRTC signalling error:", error);

        }

    };

    // CONNECT TO SOCKET.IO SERVER

    const connectToSocketServer = () => {

        if (socketRef.current?.connected) return;

        socketRef.current = io(server_url, {
            transports: ["websocket", "polling"]
        });

        socketRef.current.on("connect", () => {

            console.log("Socket connected:", socketRef.current.id);

            socketIdRef.current = socketRef.current.id;

            socketRef.current.emit(
                "join-call",
                window.location.href
            );

        });

        socketRef.current.on("signal", gotMessageFromServer);

        socketRef.current.on("user-joined", (id, clients) => {

            console.log("User joined:", id, clients);

            if (!Array.isArray(clients)) return;

            clients.forEach(peerId => {

                if (peerId === socketIdRef.current) return;

                createPeerConnection(peerId);

            });

            if (id === socketIdRef.current) {

                clients.forEach(peerId => {

                    if (peerId === socketIdRef.current) return;

                    createOffer(peerId);

                });

            }

        });

        socketRef.current.on("chat-message", addMessage);

        socketRef.current.on("user-left", (id) => {

            console.log("User left:", id);

            if (connectionsRef.current[id]) {

                connectionsRef.current[id].close();

                delete connectionsRef.current[id];

            }

            delete pendingIceCandidatesRef.current[id];

            setVideos(previousVideos => {

                const updatedVideos = previousVideos.filter(
                    item => item.socketId !== id
                );

                videoRef.current = updatedVideos;

                return updatedVideos;

            });

        });

        socketRef.current.on("disconnect", () => {

            console.log("Socket disconnected");

        });

        socketRef.current.on("connect_error", error => {

            console.error("Socket connection error:", error);

        });

    };

    // JOIN CALL

    const connect = () => {

        if (!username.trim()) {
            alert("Please enter your username");
            return;
        }

        if (!cameraStreamRef.current) {
            alert("Please wait for camera permissions or check your camera.");
            return;
        }

        setAskForUsername(false);

        connectToSocketServer();

    };

    // CAMERA TOGGLE

    const handleVideo = () => {

        const nextState = !video;

        cameraStreamRef.current
            ?.getVideoTracks()
            .forEach(track => {
                track.enabled = nextState;
            });

        setVideo(nextState);

    };

    // MICROPHONE TOGGLE

    const handleAudio = () => {

        const nextState = !audio;

        cameraStreamRef.current
            ?.getAudioTracks()
            .forEach(track => {
                track.enabled = nextState;
            });

        setAudio(nextState);

    };

    // REPLACE OUTGOING VIDEO TRACK

    const replaceOutgoingVideoTrack = async (track, stream) => {

        const connections = Object.values(connectionsRef.current);

        for (const connection of connections) {

            const videoSender = connection.getSenders().find(
                sender => sender.track?.kind === "video"
            );

            if (videoSender) {

                await videoSender.replaceTrack(track);

            } else if (track && stream) {

                connection.addTrack(track, stream);

            }

        }

    };

    // START SCREEN SHARING

    const startScreenShare = async () => {

        try {

            const displayStream =
                await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                    audio: false
                });

            const displayTrack = displayStream.getVideoTracks()[0];

            if (!displayTrack) return;

            displayStreamRef.current = displayStream;

            if (localVideoref.current) {

                localVideoref.current.srcObject = displayStream;

                localVideoref.current.play().catch(console.error);

            }

            await replaceOutgoingVideoTrack(
                displayTrack,
                displayStream
            );

            setScreen(true);

            displayTrack.onended = () => {
                stopScreenShare();
            };

        } catch (error) {

            console.error("Screen sharing error:", error);

            setScreen(false);

        }

    };

    // STOP SCREEN SHARING

    const stopScreenShare = async () => {

        const displayStream = displayStreamRef.current;

        if (!displayStream) {
            setScreen(false);
            return;
        }

        displayStreamRef.current = null;

        const cameraStream = cameraStreamRef.current;
        const cameraTrack = cameraStream?.getVideoTracks()[0];

        try {

            await replaceOutgoingVideoTrack(
                cameraTrack || null,
                cameraStream
            );

        } catch (error) {

            console.error("Could not restore camera:", error);

        }

        if (localVideoref.current) {

            localVideoref.current.srcObject = cameraStream || null;

            if (cameraStream) {
                localVideoref.current.play().catch(console.error);
            }

        }

        displayStream.getTracks().forEach(track => {

            track.onended = null;
            track.stop();

        });

        setScreen(false);

    };

    const handleScreen = () => {

        if (displayStreamRef.current) {
            stopScreenShare();
        } else {
            startScreenShare();
        }

    };

    // MEETING INVITE HELPERS

    const getMeetingCode = () => {
        const path = window.location.pathname
            .replace(/^\/+|\/+$/g, "");

        try {
            return decodeURIComponent(path);
        } catch (error) {
            return path;
        }
    };

    const getMeetingLink = () => {
        return `${window.location.origin}${window.location.pathname}`;
    };

    const copyToClipboard = async (value, label) => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(value);
            } else {
                const temporaryInput = document.createElement("textarea");
                temporaryInput.value = value;
                temporaryInput.style.position = "fixed";
                temporaryInput.style.opacity = "0";
                document.body.appendChild(temporaryInput);
                temporaryInput.select();

                const copied = document.execCommand("copy");
                document.body.removeChild(temporaryInput);

                if (!copied) {
                    throw new Error("Clipboard copy was not successful.");
                }
            }

            window.alert(`${label} copied to clipboard!`);
        } catch (error) {
            console.error("Could not copy invite details:", error);
            window.prompt(`Copy your ${label.toLowerCase()}:`, value);
        }
    };

    const handleCopyMeetingCode = () => {
        const meetingCode = getMeetingCode();

        if (meetingCode) {
            copyToClipboard(meetingCode, "Meeting code");
        }
    };

    const handleCopyMeetingLink = () => {
        copyToClipboard(getMeetingLink(), "Meeting link");
    };

    const handleShareMeeting = async () => {
        const meetingLink = getMeetingLink();
        const meetingCode = getMeetingCode();

        if (navigator.share) {
            try {
                await navigator.share({
                    title: "Join my ApnaVideoCall meeting",
                    text: `Join my meeting using code: ${meetingCode}`,
                    url: meetingLink
                });
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Meeting share failed:", error);
                    copyToClipboard(meetingLink, "Meeting link");
                }
            }
        } else {
            copyToClipboard(meetingLink, "Meeting link");
        }
    };

    // END CALL

    const handleEndCall = () => {

        cameraStreamRef.current
            ?.getTracks()
            .forEach(track => track.stop());

        displayStreamRef.current
            ?.getTracks()
            .forEach(track => track.stop());

        Object.values(connectionsRef.current).forEach(connection => {
            connection.close();
        });

        connectionsRef.current = {};
        pendingIceCandidatesRef.current = {};

        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        cameraStreamRef.current = null;
        displayStreamRef.current = null;
        window.localStream = null;

        navigate("/home");

    };

    // CHAT MESSAGE RECEIVER

    function addMessage(data, sender, socketIdSender) {

        setMessages(previousMessages => [
            ...previousMessages,
            {
                sender,
                data
            }
        ]);

        if (socketIdSender !== socketIdRef.current) {
            setNewMessages(previous => previous + 1);
        }

    }

    // SEND CHAT MESSAGE

    const sendMessage = () => {

        if (!message.trim() || !socketRef.current?.connected) return;

        socketRef.current.emit(
            "chat-message",
            message.trim(),
            username
        );

        setMessage("");

    };

    // CHAT TOGGLE

    const toggleChat = () => {

        setModal(previous => !previous);

        setNewMessages(0);

    };

    // COMPONENT UI

    return (

        <div>

            {askForUsername ? (

                <div className={styles.lobbyContainer}>

                    <h2>Enter into ApnaVideoCall</h2>

                    <TextField
                        label="Enter your name"
                        placeholder="Your name"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        variant="outlined"
                        autoComplete="name"
                        sx={{
                            width: "360px",
                            maxWidth: "85vw",

                            "& .MuiInputLabel-root": {
                                color: "#7653c6 !important"
                            },

                            "& .MuiInputLabel-root.Mui-focused": {
                                color: "#7653c6 !important"
                            },

                            "& .MuiOutlinedInput-root": {
                                backgroundColor: "#ffffff !important",
                                borderRadius: "12px",

                                "& fieldset": {
                                    borderColor: "#d8cef5"
                                },

                                "&:hover fieldset": {
                                    borderColor: "#9275df"
                                },

                                "&.Mui-focused fieldset": {
                                    borderColor: "#7653d5",
                                    borderWidth: "2px"
                                }
                            },

                            "& .MuiInputBase-input": {
                                color: "#30213f !important",
                                WebkitTextFillColor: "#30213f !important",
                                fontWeight: 600,
                                opacity: "1 !important"
                            },

                            "& input": {
                                color: "#30213f !important",
                                WebkitTextFillColor: "#30213f !important"
                            }
                        }}
                    />

                    <Button
                        variant="contained"
                        onClick={connect}
                        disabled={!username.trim()}
                    >
                        Join Call
                    </Button>

                    <div className={styles.lobbyVideo}>

                        <video
                            ref={localVideoref}
                            autoPlay
                            muted
                            playsInline
                        />

                    </div>

                </div>

            ) : (

                <div className={styles.meetVideoContainer}>

                    {/* REMOTE PARTICIPANT VIDEOS */}

                    <div className={styles.conferenceView}>

                        {videos.map(participant => (

                            <div
                                className={styles.videoTile}
                                key={participant.socketId}
                            >

                                <video
                                    data-socket={participant.socketId}
                                    ref={element => {

                                        if (
                                            element &&
                                            participant.stream &&
                                            element.srcObject !== participant.stream
                                        ) {

                                            element.srcObject = participant.stream;

                                            element.play().catch(error => {
                                                console.error(
                                                    "Remote video playback error:",
                                                    error
                                                );
                                            });

                                        }

                                    }}
                                    autoPlay
                                    playsInline
                                />

                            </div>

                        ))}

                        {videos.length === 0 && (

                            <div className={styles.waitingMessage}>
                                Waiting for another participant...
                            </div>

                        )}

                    </div>

                    {/* LOCAL CAMERA / SCREEN PREVIEW */}

                    <video
                        className={styles.meetUserVideo}
                        ref={localVideoref}
                        autoPlay
                        muted
                        playsInline
                    />

                    {/* CHAT PANEL */}

                    {showModal && (

                        <div className={styles.chatRoom}>

                            <div className={styles.chatContainer}>

                                <h2>Chat</h2>

                                <div className={styles.chattingDisplay}>

                                    {messages.length > 0 ? (

                                        messages.map((item, index) => (

                                            <div
                                                className={styles.chatMessage}
                                                key={index}
                                            >

                                                <p className={styles.senderName}>
                                                    {item.sender}
                                                </p>

                                                <p>{item.data}</p>

                                            </div>

                                        ))

                                    ) : (

                                        <p className={styles.emptyChat}>
                                            No messages yet
                                        </p>

                                    )}

                                </div>

                                <div className={styles.chattingArea}>

                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={message}
                                        onChange={e => setMessage(e.target.value)}
                                        onKeyDown={e => {
                                            if (e.key === "Enter") {
                                                sendMessage();
                                            }
                                        }}
                                        label="Enter your chat"
                                    />

                                    <Button
                                        variant="contained"
                                        onClick={sendMessage}
                                    >
                                        Send
                                    </Button>

                                </div>

                            </div>

                        </div>

                    )}

                    {/* CALL CONTROLS */}

                    <div className={styles.buttonContainers}>

                        <IconButton
                            onClick={handleVideo}
                            title={video ? "Turn camera off" : "Turn camera on"}
                            style={{ color: "white" }}
                        >
                            {video ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>

                        <IconButton
                            onClick={handleEndCall}
                            title="End call"
                            style={{ color: "red" }}
                        >
                            <CallEndIcon />
                        </IconButton>

                        <IconButton
                            onClick={handleAudio}
                            title={audio ? "Mute microphone" : "Unmute microphone"}
                            style={{ color: "white" }}
                        >
                            {audio ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        {screenAvailable && (

                            <IconButton
                                onClick={handleScreen}
                                title={screen ? "Stop sharing" : "Share screen"}
                                style={{
                                    color: screen ? "#00d4ff" : "white"
                                }}
                            >

                                {screen
                                    ? <StopScreenShareIcon />
                                    : <ScreenShareIcon />
                                }

                            </IconButton>

                        )}

                        <IconButton
                            onClick={() => setShowInviteModal(true)}
                            title="Invite people"
                            aria-label="Invite people"
                            style={{ color: "white" }}
                        >
                            <PersonAddAlt1Icon />
                        </IconButton>

                        <Badge
                            badgeContent={newMessages}
                            color="error"
                            max={999}
                        >

                            <IconButton
                                onClick={toggleChat}
                                title="Toggle chat"
                                style={{ color: "white" }}
                            >
                                <ChatIcon />
                            </IconButton>

                        </Badge>

                    </div>

                    <Dialog
                        open={showInviteModal}
                        onClose={() => setShowInviteModal(false)}
                        fullWidth
                        maxWidth="xs"
                        PaperProps={{
                            sx: {
                                borderRadius: "20px",
                                padding: { xs: "8px", sm: "12px" }
                            }
                        }}
                    >
                        <DialogTitle sx={{ color: "#30213f", fontWeight: 700 }}>
                            Invite people to your meeting
                        </DialogTitle>

                        <DialogContent>
                            <p style={{ color: "#766b83", marginTop: 0, fontSize: "14px" }}>
                                Share the meeting code or link so others can join.
                            </p>

                            <div style={{ marginTop: "18px" }}>
                                <p style={{ color: "#49376c", fontWeight: 600, marginBottom: "7px" }}>
                                    Meeting code
                                </p>
                                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={getMeetingCode()}
                                        InputProps={{ readOnly: true }}
                                    />
                                    <Button
                                        variant="outlined"
                                        onClick={handleCopyMeetingCode}
                                        sx={{ minWidth: "88px", borderRadius: "10px", textTransform: "none" }}
                                    >
                                        <ContentCopyIcon sx={{ fontSize: 17, mr: 0.5 }} /> Copy
                                    </Button>
                                </div>
                            </div>

                            <div style={{ marginTop: "18px" }}>
                                <p style={{ color: "#49376c", fontWeight: 600, marginBottom: "7px" }}>
                                    Meeting link
                                </p>
                                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={getMeetingLink()}
                                        InputProps={{ readOnly: true }}
                                    />
                                    <Button
                                        variant="outlined"
                                        onClick={handleCopyMeetingLink}
                                        sx={{ minWidth: "88px", borderRadius: "10px", textTransform: "none" }}
                                    >
                                        <ContentCopyIcon sx={{ fontSize: 17, mr: 0.5 }} /> Copy
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>

                        <DialogActions sx={{ padding: "8px 24px 18px", gap: 1 }}>
                            <Button
                                onClick={() => setShowInviteModal(false)}
                                sx={{ color: "#766b83", textTransform: "none" }}
                            >
                                Close
                            </Button>
                            <Button
                                variant="contained"
                                onClick={handleShareMeeting}
                                sx={{
                                    backgroundColor: "#6845c7",
                                    borderRadius: "10px",
                                    textTransform: "none",
                                    "&:hover": { backgroundColor: "#5635ad" }
                                }}
                            >
                                Share invitation
                            </Button>
                        </DialogActions>
                    </Dialog>

                </div>

            )}

        </div>

    );

}
