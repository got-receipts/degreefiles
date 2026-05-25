import React, { useCallback, useEffect, useState } from "react";
import { BrowserRouter as Router, Route, Switch } from "react-router-dom";
import { Alert, Container } from "react-bootstrap";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.min.css";
import Diplomas from "./contracts/Diplomas.json";
import getWeb3 from "./getWeb3";
import "./App.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import NewDiploma from "./components/NewDiploma";
import GetDiploma from "./components/GetDiploma";
import Validate from "./components/Validate";
import Invalidate from "./components/Invalidate";
import POF from "./components/POF";

const runtimeConfig = window.__REGISTRY_CONFIG__ || {};
const configuredAddress =
  runtimeConfig.contractAddress || process.env.REACT_APP_CONTRACT_ADDRESS;
const explorerTransactionUrl =
  runtimeConfig.explorerTransactionUrl ||
  process.env.REACT_APP_EXPLORER_TX_URL;

const App = () => {
  const [accounts, setAccounts] = useState([]);
  const [contract, setContract] = useState(null);
  const [depNetwork, setDepNetwork] = useState("Connecting...");
  const [connectionMessage, setConnectionMessage] = useState("");
  const [txConfirmed, setTxConfirmed] = useState(false);

  const initializeBlockchain = useCallback(async (requestAccounts = false) => {
    try {
      const web3 = await getWeb3({ requestAccounts });
      const networkId = await web3.eth.net.getId();
      const networkType = await web3.eth.net.getNetworkType();
      const deployedNetwork = Diplomas.networks && Diplomas.networks[networkId];
      const address =
        configuredAddress || (deployedNetwork && deployedNetwork.address);
      const nextAccounts = await web3.eth.getAccounts();

      if (
        requestAccounts &&
        runtimeConfig.chainId &&
        String(networkId) !== String(runtimeConfig.chainId)
      ) {
        setAccounts([]);
        setConnectionMessage(
          `Your wallet is on the wrong network. Switch it to ${
            runtimeConfig.chainLabel || "the configured registry network"
          } before issuing or invalidating a diploma.`
        );
        return;
      }

      setAccounts(nextAccounts);
      setDepNetwork(
        runtimeConfig.chainLabel ||
          process.env.REACT_APP_CHAIN_LABEL ||
          networkType
      );

      if (!address) {
        setContract(null);
        setConnectionMessage(
          "No deployed diploma registry is configured. Set REACT_APP_CONTRACT_ADDRESS for hosting or deploy the contract locally."
        );
        return;
      }

      setContract(new web3.eth.Contract(Diplomas.abi, address));
      setConnectionMessage("");
    } catch (error) {
      setContract(null);
      setConnectionMessage(
        "The diploma registry could not be reached. Check the configured network and RPC connection."
      );
      console.error(error);
    }
  }, []);

  useEffect(() => {
    initializeBlockchain();
  }, [initializeBlockchain]);

  useEffect(() => {
    if (!window.ethereum || !window.ethereum.on) return undefined;

    const handleAccountsChanged = (nextAccounts) => setAccounts(nextAccounts);
    const handleChainChanged = () => initializeBlockchain(true);
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      }
    };
  }, [initializeBlockchain]);

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast.info("Install or open a browser wallet to issue credentials.");
      return;
    }
    await initializeBlockchain(true);
  };

  const transactionToast = (receipt, action) => {
    toast.success(
      <div>
        {`${action} transaction ...${receipt.transactionHash.slice(
          -6
        )} confirmed.`}
        {explorerTransactionUrl && (
          <>
            {" "}
            <a
              href={`${explorerTransactionUrl}${receipt.transactionHash}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View transaction
            </a>
          </>
        )}
      </div>
    );
  };

  const testCreateDiplomaAction = async (diplomaData) => {
    if (!contract || !accounts[0]) return false;
    try {
      await contract.methods
        .createCert(
          diplomaData.diplomaId,
          diplomaData.expInSeconds,
          diplomaData.title,
          diplomaData.institution,
          diplomaData.student,
          diplomaData.details,
          diplomaData.fileHash
        )
        .call({ from: accounts[0] });
      return true;
    } catch (error) {
      return false;
    }
  };

  const createDiplomaAction = async (diplomaData) => {
    if (!contract || !accounts[0]) return false;
    try {
      const response = await contract.methods
        .createCert(
          diplomaData.diplomaId,
          diplomaData.expInSeconds,
          diplomaData.title,
          diplomaData.institution,
          diplomaData.student,
          diplomaData.details,
          diplomaData.fileHash
        )
        .send({ from: accounts[0] });
      transactionToast(response, "Issue");
      return response;
    } catch (error) {
      return false;
    }
  };

  const getDiplomaAction = async (certId, certAuth) => {
    if (!contract) return false;
    try {
      return await contract.methods.getCert(certId, certAuth).call();
    } catch (error) {
      return false;
    }
  };

  const validateDiplomaAction = async (certId, certAuth) => {
    if (!contract) return false;
    try {
      return await contract.methods.certValid(certId, certAuth).call();
    } catch (error) {
      return false;
    }
  };

  const pofAction = async (certId, certAuth, fileHash) => {
    if (!contract) return false;
    try {
      return await contract.methods
        .proofOfExistence(certId, certAuth, fileHash)
        .call();
    } catch (error) {
      return false;
    }
  };

  const invalidateDiplomaActionTest = async (certId) => {
    setTxConfirmed(false);
    if (!contract || !accounts[0]) return false;
    try {
      return await contract.methods
        .voidCert(certId)
        .call({ from: accounts[0] });
    } catch (error) {
      return false;
    }
  };

  const invalidateDiplomaAction = async (certId) => {
    if (!contract || !accounts[0]) return false;
    try {
      const response = await contract.methods
        .voidCert(certId)
        .send({ from: accounts[0] });
      setTxConfirmed(true);
      transactionToast(response, "Invalidation");
      return response;
    } catch (error) {
      return false;
    }
  };

  return (
    <Router>
      <Header
        accounts={accounts}
        depNetwork={depNetwork}
        onConnect={connectWallet}
      />
      <Container className="app-content">
        {connectionMessage && (
          <Alert variant="warning" className="registry-alert">
            {connectionMessage}
          </Alert>
        )}
        <Switch>
          <Route path="/get_diploma">
            <GetDiploma
              get_diploma={getDiplomaAction}
              validate_diploma={validateDiplomaAction}
            />
          </Route>
          <Route path="/validate/:dId">
            <Validate
              validate_diploma={validateDiplomaAction}
              get_diploma={getDiplomaAction}
              contract={contract}
            />
          </Route>
          <Route path="/validate">
            <Validate
              validate_diploma={validateDiplomaAction}
              get_diploma={getDiplomaAction}
              contract={contract}
            />
          </Route>
          <Route path="/pof">
            <POF proof_of_existence={pofAction} />
          </Route>
          <Route path="/invalidate_diploma">
            <Invalidate
              transaction_confirmed={txConfirmed}
              invalidate_diploma={invalidateDiplomaAction}
              invalidate_diploma_test={invalidateDiplomaActionTest}
            />
          </Route>
          <Route path="/">
            <NewDiploma
              create_diploma={createDiplomaAction}
              test_diploma={testCreateDiplomaAction}
              issuerAddress={accounts[0]}
            />
          </Route>
        </Switch>
      </Container>
      <Footer depNetwork={depNetwork} />
      <ToastContainer
        position="top-center"
        autoClose={5000}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </Router>
  );
};

export default App;
