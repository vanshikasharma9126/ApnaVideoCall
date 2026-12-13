
import axios from "axios";
import httpStatus from "http-status";
import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import server from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
    baseURL: `${server}/api/v1/users`
});

export const AuthProvider = ({ children }) => {

    const authContext = useContext(AuthContext);

    const [userData, setUserData] = useState(authContext);

    const router = useNavigate();

    // REGISTER USER
    const handleRegister = async (name, username, password) => {
        try {
            const request = await client.post("/register", {
                name,
                username,
                password
            });

            if (request.status === httpStatus.CREATED) {
                return request.data.message;
            }

            throw new Error("Registration failed");
        } catch (err) {
            console.error(
                "Registration error:",
                err.response?.data || err.message
            );
            throw err;
        }
    };

    // LOGIN USER
    const handleLogin = async (username, password) => {
        try {
            const request = await client.post("/login", {
                username,
                password
            });

            console.log("Login status:", request.status);
            console.log(
                "Token received:",
                !!request.data?.token
            );

            if (
                request.status === httpStatus.OK &&
                request.data?.token
            ) {
                // Save authentication token
                localStorage.setItem("token", request.data.token);

                // Verify token storage
                const savedToken = localStorage.getItem("token");

                console.log("Token saved successfully:", !!savedToken);

                if (!savedToken) {
                    throw new Error("Unable to save authentication token");
                }

                // Redirect after successful login
                router("/home");
            } else {
                throw new Error(
                    "Login response did not contain a valid token"
                );
            }

        } catch (err) {
            console.error(
                "Login failed:",
                err.response?.data || err.message
            );

            throw err;
        }
    };

    // GET USER MEETING HISTORY
    const getHistoryOfUser = async () => {
        try {
            const token = localStorage.getItem("token");

            const request = await client.get("/get_all_activity", {
                params: {
                    token
                }
            });

            return request.data;

        } catch (err) {
            console.error(
                "Get history error:",
                err.response?.data || err.message
            );
            throw err;
        }
    };

    // ADD MEETING TO USER HISTORY
    const addToUserHistory = async (meetingCode) => {
        try {
            const token = localStorage.getItem("token");

            const request = await client.post("/add_to_activity", {
                token,
                meeting_code: meetingCode
            });

            return request;

        } catch (err) {
            console.error(
                "Add history error:",
                err.response?.data || err.message
            );
            throw err;
        }
    };

    const data = {
        userData,
        setUserData,
        addToUserHistory,
        getHistoryOfUser,
        handleRegister,
        handleLogin
    };

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    );
};
