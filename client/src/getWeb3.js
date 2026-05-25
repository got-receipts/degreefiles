import Web3 from "web3";

const runtimeConfig = window.__REGISTRY_CONFIG__ || {};
const rpcUrl = runtimeConfig.rpcUrl || process.env.REACT_APP_RPC_URL;

const getWeb3 = async ({ requestAccounts = false } = {}) => {
  if (requestAccounts && window.ethereum) {
    const web3 = new Web3(window.ethereum);
    await window.ethereum.request({ method: "eth_requestAccounts" });
    return web3;
  }

  if (rpcUrl) {
    return new Web3(new Web3.providers.HttpProvider(rpcUrl));
  }

  if (window.ethereum) {
    return new Web3(window.ethereum);
  }

  return new Web3(
    new Web3.providers.HttpProvider("http://127.0.0.1:7545")
  );
};

export default getWeb3;
