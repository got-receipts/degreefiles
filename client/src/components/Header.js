import React from "react";
import { Button, Nav, Navbar } from "react-bootstrap";
import { Link } from "react-router-dom";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faGraduationCap } from "@fortawesome/free-solid-svg-icons";

const shortAddress = (address) =>
  address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

const Header = ({ accounts = [], depNetwork, onConnect }) => {
  const address = accounts[0];
  return (
    <Navbar collapseOnSelect expand="lg" className="app-navbar" variant="dark">
      <Navbar.Brand as={Link} to="/">
        <span className="brand-mark">
          <FontAwesomeIcon icon={faGraduationCap} />
        </span>
        University at Albany Diploma Registry
      </Navbar.Brand>
      <Navbar.Toggle aria-controls="registry-navigation" />
      <Navbar.Collapse id="registry-navigation">
        <Nav className="mr-auto">
          <Nav.Link as={Link} to="/">
            Issue
          </Nav.Link>
          <Nav.Link as={Link} to="/get_diploma">
            Retrieve
          </Nav.Link>
          <Nav.Link as={Link} to="/validate">
            Validate
          </Nav.Link>
          <Nav.Link as={Link} to="/pof">
            Verify PDF
          </Nav.Link>
          <Nav.Link as={Link} to="/invalidate_diploma">
            Invalidate
          </Nav.Link>
        </Nav>
        <span className="network-pill">{depNetwork}</span>
        {address ? (
          <CopyToClipboard text={address}>
            <Button
              variant="outline-light"
              size="sm"
              className="wallet-button"
              title="Copy issuer wallet address"
            >
              {shortAddress(address)} <FontAwesomeIcon icon={faCopy} />
            </Button>
          </CopyToClipboard>
        ) : (
          <Button
            variant="outline-light"
            size="sm"
            className="wallet-button"
            onClick={onConnect}
          >
            Connect issuer wallet
          </Button>
        )}
      </Navbar.Collapse>
    </Navbar>
  );
};

export default Header;
