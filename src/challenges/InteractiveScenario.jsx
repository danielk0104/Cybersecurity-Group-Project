
import React, { useState, useEffect } from "react";

const scenarios = {
    Beginner: {
        title: "Spot the Phishing Email",
        description: "Examine the email carefully and click on anything you think is suspicious.",
    },
    Intermediate: {
        title: "Spot the Banking Threats",
        description: "Examine the banking page and identify anything that could put a user's money or information at risk.",
    },
    Advanced: {
        title: "Spot the Shopping Scams",
        description: "Examine the shopping website and identify anything that could indicate a scam.",
    },
};

const explanations = {
    sender: {
        title: "Suspicious sender address",
        text: "The sender address uses an unfamiliar domain rather than the university's official domain. Attackers often use addresses that look similar to trusted organisations to trick people into replying.",
    },
    urgency: {
        title: "Urgent language",
        text: "The email creates pressure by suggesting that immediate action is required. Scammers use urgency to make people act without checking whether a message is genuine.",
    },
    password: {
        title: "Password request",
        text: "Legitimate IT departments should not ask you to send your password through email. Attackers use these requests to steal login details and access accounts.",
    },
    link: {
        title: "Suspicious verification link",
        text: "The link leads to an untrusted website. It could imitate a genuine university login page and capture your username and password.",
    },
    domain: {
        title: "Unfamiliar banking domain",
        text: "The website address does not match the bank's genuine domain. Fake banking websites are designed to steal login details and financial information.",
    },
    alert: {
        title: "Pressure to act immediately",
        text: "The warning creates panic by claiming that the account will be blocked. Scammers use frightening messages to make people act before checking with their bank.",
    },
    bankDetails: {
        title: "Request for sensitive information",
        text: "A genuine bank should not ask you to enter sensitive details through an unexpected message or suspicious page. This information could be used to access your account.",
    },
    sms: {
        title: "Unexpected SMS link",
        text: "Following an unexpected link in a text message can take you to a fake banking website. Always access your bank through its official app or by typing its address yourself.",
    },
    shopDomain: {
        title: "Suspicious shopping domain",
        text: "The website address is unfamiliar and may be pretending to be a genuine retailer. Check the domain carefully before entering personal or payment information.",
    },
    price: {
        title: "Unrealistically low price",
        text: "A price that is far below the normal market value can be used to attract victims. Scammers often advertise fake bargains to encourage quick purchases.",
    },
    reviews: {
        title: "Potentially fake reviews",
        text: "An unusual pattern of overly positive or repetitive reviews may indicate that the reviews have been fabricated to make the website appear trustworthy.",
    },
    payment: {
        title: "Bank transfer only",
        text: "A seller that only accepts bank transfers may be trying to avoid payment protections. If the seller is fraudulent, recovering your money can be difficult.",
    },
};

const threats = {
    Beginner: ["sender", "urgency", "password", "link"],
    Intermediate: ["domain", "alert", "bankDetails", "sms"],
    Advanced: ["shopDomain", "price", "reviews", "payment"],
};

function InteractiveScenario({ difficulty }) {
    const [found, setFound] = useState([]);
    const [missed, setMissed] = useState([]);
    const [feedback, setFeedback] = useState(null);
    const [score, setScore] = useState(0);
    const [scenarioComplete, setScenarioComplete] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    const scenario = scenarios[difficulty];
    const totalThreats = threats[difficulty] || [];
    const finished = found.length === totalThreats.length;

    // Load saved scenario completion when the difficulty changes.
    useEffect(() => {
        let active = true;

        async function loadScenarioProgress() {
            setFound([]);
            setMissed([]);
            setFeedback(null);
            setScore(0);
            setScenarioComplete(false);
            setSaveError("");
            setSaving(false);

            try {
                const response = await fetch(
                    "http://localhost:5000/api/scenario-progress",
                    {
                        credentials: "include",
                    }
                );

                if (!response.ok) {
                    throw new Error("Could not load scenario progress.");
                }

                const data = await response.json();

                if (active) {
                    const completed =
                        data.completedScenarios?.includes(difficulty) || false;

                    setScenarioComplete(completed);

                    if (completed) {
                        setFound(threats[difficulty] || []);
                    }
                }
            } catch (error) {
                console.error("Could not load scenario progress:", error);
                if (active) {
                    setScenarioComplete(false);
                }
            }
        }

        loadScenarioProgress();

        return () => {
            active = false;
        };
    }, [difficulty]);

    // Save scenario completion after all four threats are found.
    const saveScenarioCompletion = async (foundThreats) => {
        if (saving || scenarioComplete) {
            return;
        }

        setSaving(true);
        setSaveError("");

        try {
            const response = await fetch(
                `http://localhost:5000/api/scenarios/${difficulty}/complete`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ found: foundThreats }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Could not save scenario completion."
                );
            }

            setScenarioComplete(true);
        } catch (error) {
            console.error("Scenario completion error:", error);
            setSaveError(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleClick = (id) => {
        if (
            found.includes(id) ||
            missed.includes(id) ||
            finished ||
            saving
        ) {
            return;
        }

        if (totalThreats.includes(id)) {
            const updatedFound = [...found, id];

            setFound(updatedFound);
            setScore((previous) => previous + 10);
            setFeedback({
                correct: true,
                title: explanations[id].title,
                text: explanations[id].text,
            });

            if (updatedFound.length === totalThreats.length) {
                saveScenarioCompletion(updatedFound);
            }
        } else {
            setMissed((previous) => [...previous, id]);
            setScore((previous) => Math.max(0, previous - 2));
            setFeedback({
                correct: false,
                title: "That element is not a threat",
                text: "This part of the page does not appear to be suspicious. Look carefully at the other details.",
            });
        }
    };

    const resetGame = () => {
        setFound([]);
        setMissed([]);
        setFeedback(null);
        setScore(0);
        setSaveError("");
    };

    const Target = ({ id, children, block = false }) => {
        const isFound = found.includes(id);
        const isMissed = missed.includes(id);

        return (
            <button
                type="button"
                onClick={() => handleClick(id)}
                disabled={isFound || isMissed || finished || saving}
                className={`
                    ${block ? "block w-full text-left" : "inline"}
                    rounded transition-all duration-300 cursor-default
                    ${isFound
                        ? "bg-green-100 text-green-900 ring-2 ring-green-400 px-1"
                        : ""}
                    ${isMissed
                        ? "bg-gray-100 text-gray-500 px-1"
                        : ""}
                `}
            >
                {children}
                {isFound && <span className="ml-1 text-green-700">✓</span>}
            </button>
        );
    };

    if (!scenario) {
        return null;
    }

    return (
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">
                        {scenario.title}
                    </h2>
                    <p className="text-gray-600 mt-1">
                        {scenario.description}
                    </p>
                </div>

                <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-lg font-semibold">
                    Score: {score}
                </div>
            </div>

            <div className="flex justify-between text-sm text-gray-600 mb-3">
                <span>Threats found: {found.length}/{totalThreats.length}</span>
                <span>Click on suspicious elements</span>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{
                        width: `${(found.length / totalThreats.length) * 100}%`,
                    }}
                />
            </div>

            {/* Beginner: simulated phishing email */}
            {difficulty === "Beginner" && (
                <div className="border rounded-lg overflow-hidden bg-gray-50">
                    <div className="bg-gray-800 text-white p-4">
                        <h3 className="font-bold">University Mail</h3>
                    </div>

                    <div className="p-5 bg-white">
                        <p className="text-sm text-gray-500 mb-2">
                            Inbox / Important
                        </p>

                        <div className="border-b pb-4 mb-4">
                            <p className="font-semibold text-lg">
                                <Target id="urgency">
                                    URGENT: Your University Account Will Be Suspended!
                                </Target>
                            </p>

                            <p className="text-sm text-gray-600 mt-2">
                                From:{" "}
                                <Target id="sender">
                                    it-support@university-account-help.com
                                </Target>
                            </p>
                        </div>

                        <p className="mb-4">Dear Student,</p>

                        <p className="mb-4">
                            We have detected unusual activity on your university account.
                        </p>

                        <p className="mb-4">
                            To prevent your account from being permanently suspended,
                            please reply with your university{" "}
                            <Target id="password">
                                username and password
                            </Target>
                            {" "}so our IT team can verify your identity.
                        </p>

                        <p className="mb-4">
                            Alternatively, complete the verification process below:
                        </p>

                        <Target id="link">
                            <span className="text-blue-700 underline">
                                Verify Your Account Here
                            </span>
                        </Target>

                        <p className="mt-6 text-sm text-gray-500">
                            Thank you,
                            <br />
                            University IT Support
                        </p>
                    </div>
                </div>
            )}

            {/* Intermediate: simulated banking website */}
            {difficulty === "Intermediate" && (
                <div className="border rounded-lg overflow-hidden bg-gray-50">
                    <div className="bg-blue-900 text-white p-4">
                        <h3 className="font-bold text-lg">SecureBank Online</h3>
                        <p className="text-sm">Online Banking</p>
                    </div>

                    <div className="p-5 bg-white">
                        <div className="mb-5">
                            <p className="text-sm text-gray-500">
                                Website address
                            </p>
                            <Target id="domain">
                                <span className="font-semibold">
                                    https://securebank-login-verify.net
                                </span>
                            </Target>
                        </div>

                        <Target id="alert" block>
                            <div className="bg-red-100 border border-red-300 text-red-800 p-4 rounded mb-5">
                                <strong>URGENT SECURITY ALERT!</strong>
                                <p className="mt-1">
                                    Your account will be permanently locked in 30 minutes
                                    unless you verify your details immediately.
                                </p>
                            </div>
                        </Target>

                        <h4 className="font-semibold text-lg mb-3">
                            Verify Your Banking Account
                        </h4>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm text-gray-600">
                                    Account username
                                </label>
                                <div className="border rounded p-2 bg-gray-50">
                                    Enter username
                                </div>
                            </div>

                            <Target id="bankDetails" block>
                                <div className="border-2 border-gray-300 rounded p-3">
                                    <p className="font-semibold">
                                        Enter your full card number, PIN and online
                                        banking password to continue.
                                    </p>
                                </div>
                            </Target>

                            <div>
                                <label className="block text-sm text-gray-600">
                                    Security code
                                </label>
                                <div className="border rounded p-2 bg-gray-50">
                                    Enter security code
                                </div>
                            </div>

                            <Target id="sms" block>
                                <div className="bg-yellow-50 border border-yellow-300 rounded p-3">
                                    <p className="font-semibold">
                                        This verification page was opened from an
                                        unexpected SMS link.
                                    </p>
                                    <p className="text-sm mt-1">
                                        Continue to confirm your identity.
                                    </p>
                                </div>
                            </Target>

                            <button
                                type="button"
                                disabled
                                className="bg-blue-800 text-white px-5 py-2 rounded opacity-60"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Advanced: simulated shopping website */}
            {difficulty === "Advanced" && (
                <div className="border rounded-lg overflow-hidden bg-gray-50">
                    <div className="bg-gray-900 text-white p-4">
                        <h3 className="font-bold text-lg">TechDeals Online</h3>
                        <p className="text-sm">Electronics at unbeatable prices</p>
                    </div>

                    <div className="p-5 bg-white">
                        <div className="mb-5">
                            <p className="text-sm text-gray-500">
                                Website address
                            </p>
                            <Target id="shopDomain">
                                <span className="font-semibold">
                                    http://techdeals-clearance-sale.shop
                                </span>
                            </Target>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center">
                                <span className="text-7xl">💻</span>
                            </div>

                            <div>
                                <h4 className="text-xl font-bold mb-2">
                                    Premium Laptop Pro
                                </h4>

                                <p className="text-gray-600 mb-3">
                                    High-performance laptop with the latest features.
                                </p>

                                <Target id="price" block>
                                    <p className="text-2xl font-bold text-green-700 mb-3">
                                        £49.99
                                    </p>
                                </Target>

                                <Target id="reviews" block>
                                    <div className="border rounded p-3 mb-4">
                                        <p className="font-semibold">
                                            Customer reviews
                                        </p>
                                        <p className="text-yellow-500">★★★★★</p>
                                        <p className="text-sm">
                                            "Amazing product! Best purchase ever!"
                                        </p>
                                        <p className="text-sm">
                                            "Perfect! Perfect! Perfect!"
                                        </p>
                                        <p className="text-sm">
                                            "Best shop online! Highly recommended!"
                                        </p>
                                    </div>
                                </Target>

                                <p className="text-sm text-gray-600 mb-3">
                                    Free delivery on all orders.
                                </p>

                                <Target id="payment" block>
                                    <div className="border-2 border-red-300 bg-red-50 rounded p-3">
                                        <p className="font-semibold text-red-800">
                                            Payment method: Bank transfer only
                                        </p>
                                        <p className="text-sm text-red-700 mt-1">
                                            Send payment directly to our bank account
                                            to complete your order.
                                        </p>
                                    </div>
                                </Target>

                                <button
                                    type="button"
                                    disabled
                                    className="bg-blue-700 text-white px-5 py-2 rounded mt-4 opacity-60"
                                >
                                    Buy Now
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Feedback after clicking an element */}
            {feedback && (
                <div
                    className={`mt-5 p-4 rounded-lg border ${
                        feedback.correct
                            ? "bg-green-50 border-green-300"
                            : "bg-gray-100 border-gray-300"
                    }`}
                >
                    <h4 className="font-bold mb-1">
                        {feedback.correct ? "Correct! " : "Not quite. "}
                        {feedback.title}
                    </h4>
                    <p className="text-sm text-gray-700">
                        {feedback.text}
                    </p>
                </div>
            )}

            {/* Completion message */}
            {finished && (
                <div className="mt-5 bg-green-50 border border-green-300 rounded-lg p-5">
                    <h3 className="text-xl font-bold text-green-800">
                        Scenario completed!
                    </h3>
                    <p className="text-green-800 mt-2">
                        You successfully identified all {totalThreats.length} threats.
                    </p>
                    <p className="font-semibold mt-2">
                        Final score: {score}
                    </p>

                    {saving && (
                        <p className="mt-2 text-blue-700">
                            Saving your progress...
                        </p>
                    )}

                    {scenarioComplete && (
                        <p className="mt-2 font-semibold text-green-700">
                            Your scenario completion has been saved!
                        </p>
                    )}

                    {saveError && (
                        <div className="mt-3 text-red-700">
                            <p>{saveError}</p>
                            <button
                                type="button"
                                onClick={() => saveScenarioCompletion(found)}
                                disabled={saving}
                                className="underline font-semibold mt-1"
                            >
                                Try saving again
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={resetGame}
                        className="mt-4 bg-green-700 text-white px-5 py-2 rounded-lg hover:bg-green-800"
                    >
                        Play Again
                    </button>
                </div>
            )}

            {scenarioComplete && !finished && (
                <p className="mt-4 font-semibold text-green-700">
                    You have already completed this scenario. You can play again for practice.
                </p>
            )}

            <p className="text-xs text-gray-500 mt-5">
                This is a simulated cybersecurity exercise. Do not enter real
                passwords, banking details or payment information.
            </p>
        </div>
    );
}

export default InteractiveScenario;
