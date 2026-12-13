
import * as React from "react";

import {
    Avatar,
    Box,
    Button,
    CssBaseline,
    Paper,
    Snackbar,
    TextField
} from "@mui/material";

import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

import { createTheme, ThemeProvider } from "@mui/material/styles";
import { AuthContext } from "../contexts/AuthContext";

import "../styles/authentication.css";

const defaultTheme = createTheme();

const wallpapers = [
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1800&q=85",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=85"
];

export default function Authentication() {

    const [username, setUsername] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [name, setName] = React.useState("");

    const [error, setError] = React.useState("");
    const [message, setMessage] = React.useState("");

    const [formState, setFormState] = React.useState(0);
    const [open, setOpen] = React.useState(false);
    const [loading, setLoading] = React.useState(false);

    const [wallpaper, setWallpaper] = React.useState(
        () => wallpapers[Math.floor(Math.random() * wallpapers.length)]
    );

    const { handleRegister, handleLogin } =
        React.useContext(AuthContext);

    const handleAuth = async (event) => {
        event.preventDefault();

        if (loading) return;

        setError("");
        setLoading(true);

        try {
            if (formState === 0) {

                await handleLogin(username, password);

            } else {

                const result = await handleRegister(
                    name,
                    username,
                    password
                );

                setUsername("");
                setPassword("");
                setName("");

                setMessage(result || "Registration successful");
                setOpen(true);

                setFormState(0);
            }

        } catch (err) {

            console.error(
                "Authentication error:",
                err.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Authentication failed. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    const changeForm = (state) => {
        setFormState(state);
        setError("");
        setPassword("");
    };

    return (
        <ThemeProvider theme={defaultTheme}>
            <CssBaseline />

            <Box component="main" className="apnaAuth">

                {/* LEFT IMAGE PANEL */}
                <section className="authVisual">

                    {wallpaper && (
                        <img
                            className="authWallpaper"
                            src={wallpaper}
                            alt="Scenic nature background"
                            onError={() => setWallpaper(null)}
                        />
                    )}

                    <div className="authImageOverlay"></div>

                    <div className="authVisualContent">

                        <div
                            className="authBrand"
                            onClick={() => window.location.href = "/"}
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

                        <div className="authWelcome">

                            <span className="authEyebrow">
                                SIMPLE. PERSONAL. CONNECTED.
                            </span>

                            <h1>
                                Bring people
                                <br />
                                closer, wherever
                                <br />
                                <span>life takes you.</span>
                            </h1>

                            <p>
                                Make every conversation count.
                                Connect with the people who matter,
                                no matter the distance.
                            </p>

                        </div>

                        <div className="authVisualFooter">
                            <span className="authFooterDot"></span>
                            A better way to stay connected.
                        </div>

                    </div>

                </section>

                {/* RIGHT FORM PANEL */}
                <Paper
                    elevation={0}
                    square
                    className="authFormPanel"
                >

                    <div className="authFormContainer">

                        {/* MOBILE BRAND */}
                        <div className="authMobileBrand">
                            <img
                                src="/apna-favicon.png"
                                alt="ApnaVideoCall logo"
                            />

                            <div>
                                <h2>ApnaVideoCall<span>.</span></h2>
                                <p>CONNECT WITHOUT DISTANCE</p>
                            </div>
                        </div>

                        <div className="authFormHeading">

                            <Avatar className="authLockAvatar">
                                <LockOutlinedIcon />
                            </Avatar>

                            <span className="authSectionLabel">
                                {formState === 0
                                    ? "WELCOME BACK"
                                    : "GET STARTED"}
                            </span>

                            <h2>
                                {formState === 0
                                    ? "Welcome back!"
                                    : "Create your account"}
                            </h2>

                            <p>
                                {formState === 0
                                    ? "Sign in to continue your conversations."
                                    : "Join ApnaVideoCall and stay connected."}
                            </p>

                        </div>

                        {/* SIGN IN / SIGN UP TABS */}
                        <div className="authTabs">

                            <button
                                type="button"
                                className={
                                    formState === 0
                                        ? "authTab active"
                                        : "authTab"
                                }
                                onClick={() => changeForm(0)}
                            >
                                Sign In
                            </button>

                            <button
                                type="button"
                                className={
                                    formState === 1
                                        ? "authTab active"
                                        : "authTab"
                                }
                                onClick={() => changeForm(1)}
                            >
                                Sign Up
                            </button>

                        </div>

                        {/* FORM */}
                        <Box
                            component="form"
                            noValidate
                            onSubmit={handleAuth}
                            className="authForm"
                        >

                            {formState === 1 && (
                                <TextField
                                    fullWidth
                                    required
                                    label="Full Name"
                                    name="name"
                                    autoComplete="name"
                                    value={name}
                                    onChange={(e) =>
                                        setName(e.target.value)
                                    }
                                    className="authInput"
                                />
                            )}

                            <TextField
                                fullWidth
                                required
                                label="Username"
                                name="username"
                                autoComplete="username"
                                value={username}
                                onChange={(e) =>
                                    setUsername(e.target.value)
                                }
                                className="authInput"
                            />

                            <TextField
                                fullWidth
                                required
                                label="Password"
                                name="password"
                                type="password"
                                autoComplete={
                                    formState === 0
                                        ? "current-password"
                                        : "new-password"
                                }
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                                className="authInput"
                            />

                            {error && (
                                <div className="authError">
                                    {error}
                                </div>
                            )}

                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                disabled={
                                    loading ||
                                    !username.trim() ||
                                    !password ||
                                    (formState === 1 && !name.trim())
                                }
                                endIcon={
                                    !loading
                                        ? <ArrowForwardRoundedIcon />
                                        : null
                                }
                                className="authSubmitButton"
                            >
                                {loading
                                    ? "Please wait..."
                                    : formState === 0
                                        ? "Sign In"
                                        : "Create Account"}
                            </Button>

                        </Box>

                        <div className="authSwitchText">
                            {formState === 0
                                ? "Don't have an account?"
                                : "Already have an account?"}

                            <button
                                type="button"
                                onClick={() =>
                                    changeForm(formState === 0 ? 1 : 0)
                                }
                            >
                                {formState === 0
                                    ? "Sign Up"
                                    : "Sign In"}
                            </button>
                        </div>

                        <div className="authBottomNote">
                            <span></span>
                            Your conversations, closer than ever.
                        </div>

                    </div>

                </Paper>

            </Box>

            <Snackbar
                open={open}
                autoHideDuration={4000}
                message={message}
                onClose={() => setOpen(false)}
            />

        </ThemeProvider>
    );
}
