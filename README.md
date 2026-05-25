# University at Albany Diploma Registry

A University at Albany credential dApp that issues a designed diploma PDF and
registers its exact SHA-256 fingerprint on chain. Recipients can retrieve the
document, download the same digital verification copy, validate the credential
status, and prove that an uploaded PDF is the registered copy.

## Credential Flow

1. The authorized university issuer connects its wallet and completes the
   registrar form.
2. The browser creates a deterministic, crisp PDF styled for the State
   University of New York, University at Albany and marked as a digital
   verification copy.
3. The `Diplomas` contract records the diploma fields and PDF SHA-256 proof
   under the issuing wallet.
4. The verifiable PDF downloads after transaction confirmation.
5. A student can print a clean framing copy without registry markings.
6. Anyone can validate the record or upload the verifiable PDF on the Verify
   PDF page.

The verifiable PDF contains only registry-backed credential fields and designated
authority lines rather than reproduced signatures, so a later download
recreates the exact file fingerprint. Editing the PDF invalidates its document
proof. The clean framing copy intentionally has no verification markings and
does not match the registered PDF fingerprint.

## Application Areas

- **Issue** creates a diploma and downloadable official PDF.
- **Retrieve** renders a registered document, verifiable PDF download, and
  print-ready framing copy when the credential is currently valid.
- **Validate** retains public on-chain status validation.
- **Verify PDF** retains proof-of-existence verification for the document hash.
- **Invalidate** allows the original issuing wallet to revoke a credential.

For new contract deployments, only the deploying university wallet can issue
or invalidate credentials, and issuance is restricted to the University at
Albany record name. Invalidated credentials store their void timestamp and
inactive or expired records remain retrievable for audit while `certValid`
still determines validity. The registry contract cannot be destroyed, so the
validation record remains durable after deployment.

## Local Development

Requirements: Node.js, npm, Truffle, Ganache, and a browser wallet such as
MetaMask.

```bash
npm install
cd client
npm ci --ignore-scripts
cd ..
truffle compile
truffle migrate --network development
node scripts/check-registry.js
cd client
npm start
```

The client dependency tree is from the original Web3 application and includes
an obsolete native post-install hook; the frontend build does not use that
native package, so dependency installation deliberately disables lifecycle
scripts.

`node scripts/check-registry.js` runs an integration check against the local
Ganache deployment connection, covering authorized issuance, PDF proof,
unapproved issuers, institution enforcement, and revocation audit history.

`truffle compile` writes the deployed artifact to
`client/src/contracts/Diplomas.json`. A minimal ABI is included so hosted
builds no longer fail when no local Truffle compilation has run.

For local reads without a generated deployment entry, create `client/.env`:

```bash
REACT_APP_CONTRACT_ADDRESS=0xYourLocalOrPublicContractAddress
REACT_APP_RPC_URL=http://127.0.0.1:7545
REACT_APP_CHAIN_LABEL=Local Ganache
```

## Public Contract Deployment

Rinkeby is no longer used. The provided Truffle configuration includes Sepolia
as an example public test network. Create `.env` from `.env.example`, fund the
deployment wallet with test ETH, and deploy:

```bash
truffle migrate --network sepolia
```

Record the deployed `Diplomas` contract address. Deploy the contract from the
authorized university wallet; that wallet is the only issuer. It must select
the same chain in its browser wallet when creating or invalidating credentials.

## Railway Deployment

The repository contains a `Dockerfile`, `railway.toml`, and a production
`server.js`. The server serves the React single-page app, exposes `/health`,
and injects public registry configuration at runtime.

1. Create a Railway service from this repository.
2. Set these Railway service variables:

```bash
CONTRACT_ADDRESS=0xYourDeployedDiplomasContractAddress
RPC_URL=https://your-public-chain-rpc-url
CHAIN_LABEL=Sepolia
CHAIN_ID=11155111
EXPLORER_TX_URL=https://sepolia.etherscan.io/tx/
```

3. Deploy the service and generate a Railway public domain.
4. Open the public domain to validate or retrieve records; connect a wallet on
   the configured chain to issue or invalidate records.

`RPC_URL` and `CONTRACT_ADDRESS` are public frontend connection values. Never
put a wallet seed phrase or private key in frontend or hosting runtime values.
The deployment seed phrase is only used locally while deploying the contract.

Railway deployment configuration follows its official Dockerfile and
configuration-as-code guidance:
[Dockerfiles](https://docs.railway.com/builds/dockerfiles) and
[Config as Code](https://docs.railway.com/reference/config-as-code).
