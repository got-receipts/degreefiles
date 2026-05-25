const HDWalletProvider = require("@truffle/hdwallet-provider");
require("dotenv").config();
const path = require("path");

module.exports = {
  // See <http://truffleframework.com/docs/advanced/configuration>
  // to customize your Truffle configuration!
  contracts_build_directory: path.join(__dirname, "client/src/contracts"),
  contracts_directory: "./contracts",
  networks: {
    development: {
      port: 7545,
      host: "127.0.0.1",
      network_id: "*", // Match any network id
    },
    sepolia: {
      provider: function () {
        return new HDWalletProvider(
          process.env.SEED_PHRASE,
          process.env.RPC_URL
        );
      },
      network_id: 11155111,
    },
  },
  compilers: {
    solc: {
      version: "^0.7.0",
    },
  },
};
