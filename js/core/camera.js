/* =========================================
   VALÉORIN — STUDIO CAMERA
   ========================================= */

import * as THREE from "three";


/* Default Camera Settings */

const CAMERA_DEFAULTS = {

    fov: 35,

    near: 0.1,

    far: 2000,

    position: {

        x: 0,
        y: 18,
        z: 48

    }

};


/* Create Camera */

export function createCamera(container) {

    const width = Math.max(
        container.clientWidth,
        1
    );

    const height = Math.max(
        container.clientHeight,
        1
    );


    const camera = new THREE.PerspectiveCamera(

        CAMERA_DEFAULTS.fov,

        width / height,

        CAMERA_DEFAULTS.near,

        CAMERA_DEFAULTS.far

    );


    camera.name = "StudioCamera";

    resetCamera(camera);


    console.log(
        "VALÉORIN | Camera initialized"
    );

    return camera;

}


/* Reset Camera */

export function resetCamera(camera) {

    camera.position.set(

        CAMERA_DEFAULTS.position.x,

        CAMERA_DEFAULTS.position.y,

        CAMERA_DEFAULTS.position.z

    );

    camera.up.set(0, 1, 0);

    camera.lookAt(0, 0, 0);

    camera.updateProjectionMatrix();

}


/* Front View */

export function frontView(camera) {

    camera.position.set(0, 0, 50);

    camera.lookAt(0, 0, 0);

}


/* Top View */

export function topView(camera) {

    camera.position.set(0, 50, 0.01);

    camera.lookAt(0, 0, 0);

}


/* Side View */

export function sideView(camera) {

    camera.position.set(50, 0, 0);

    camera.lookAt(0, 0, 0);

}


/* Bottom View */

export function bottomView(camera) {

    camera.position.set(0, -50, 0.01);

    camera.lookAt(0, 0, 0);

}